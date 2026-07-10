import os
import logging

import psycopg2
from psycopg2.extras import Json
from sentence_transformers import SentenceTransformer

logger = logging.getLogger(__name__)

DSN = os.getenv("DB_DSN", "postgresql://indexer:indexer@localhost:5433/siteindex")
MODEL_NAME = os.getenv("EMBEDDING_MODEL", "intfloat/multilingual-e5-base")  # dim=768, multilingual, IR-optimised
CHUNK_SIZE = int(os.getenv("CHUNK_SIZE", "700"))  # chars per chunk
CHUNK_OVERLAP = int(os.getenv("CHUNK_OVERLAP", "150"))  # chars overlap between consecutive chunks

model = SentenceTransformer(MODEL_NAME)


def chunk_text(text, max_chars=CHUNK_SIZE, overlap=CHUNK_OVERLAP):
    """Split *text* into chunks of ~max_chars with *overlap* chars carried over."""
    words = text.split()
    chunks, current, length = [], [], 0
    for w in words:
        current.append(w)
        length += len(w) + 1
        if length >= max_chars:
            chunks.append(" ".join(current))
            # carry the last ~overlap chars into the next chunk
            tail, tail_len = [], 0
            for tw in reversed(current):
                if tail_len + len(tw) + 1 > overlap:
                    break
                tail.insert(0, tw)
                tail_len += len(tw) + 1
            current, length = tail, tail_len
    if current:
        chunks.append(" ".join(current))
    return chunks


def run(dsn=None, stop_check=None):
    """
    Embed all pages that have text but no chunks yet.

    Args:
        dsn: database connection string (defaults to module-level DSN).
        stop_check: optional callable returning True to abort early.
    Returns:
        Tuple (pages_embedded, chunks_created).
    """
    dsn = dsn or DSN
    conn = psycopg2.connect(dsn)
    cur = conn.cursor()

    cur.execute("""
        SELECT p.id, p.title, p.text_content
        FROM pages p
        WHERE length(p.text_content) > 50
          AND NOT EXISTS (
              SELECT 1 FROM page_chunks c WHERE c.page_id = p.id
          )
    """)
    pages = cur.fetchall()
    logger.info("Embedding %d pages...", len(pages))

    pages_done = 0
    chunks_done = 0

    for page_id, title, text in pages:
        if stop_check and stop_check():
            logger.info("Embedding stopped by request.")
            break

        chunks = chunk_text(text)
        if not chunks:
            continue

        # E5 models require a "passage: " prefix on documents at index time
        # and a "query: " prefix on queries at search time.
        title_prefix = f"{title}. " if title else ""
        embed_inputs = [f"passage: {title_prefix}{chunk}" for chunk in chunks]
        embeddings = model.encode(embed_inputs, convert_to_numpy=True, show_progress_bar=False)

        for ix, (chunk, emb) in enumerate(zip(chunks, embeddings)):
            tsv_input = f"{title_prefix}{chunk}"  # tsvector doesn't need the E5 prefix
            cur.execute(
                """
                INSERT INTO page_chunks (page_id, chunk_ix, content, embedding, content_tsv, metadata)
                VALUES (%s, %s, %s, %s::vector, to_tsvector('portuguese', %s), %s)
                """,
                (page_id, ix, chunk, emb.tolist(), tsv_input, Json({})),
            )
        conn.commit()
        pages_done += 1
        chunks_done += len(chunks)
        logger.info("  Embedded page_id=%s (%d chunks)", page_id, len(chunks))

    cur.close()
    conn.close()
    logger.info("Embedding done. pages=%d chunks=%d", pages_done, chunks_done)
    return pages_done, chunks_done


if __name__ == "__main__":
    run()
