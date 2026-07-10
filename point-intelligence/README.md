# Site Indexer

A full-stack web crawler that indexes a site (+ 1-level external links),
stores content in PostgreSQL with pgvector, and exposes semantic search
and RAG Q&A via a FastAPI endpoint.

## Stack

- **Scrapy** – crawling
- **PostgreSQL + pgvector** – document store + vector index
- **sentence-transformers** – local embeddings (intfloat/multilingual-e5-base, dim=768)
- **FastAPI** – semantic search API + stub RAG endpoints

## Quick start

```bash
# 1. Start Postgres
docker-compose up -d

# 2. Install Python deps
pip install -r requirements.txt

# 3. Crawl a site
cd site_indexer
scrapy crawl site -a start_url=https://www.dgterritorio.gov.pt
cd ..

# 4. Generate embeddings
python embedder.py

# 5. Start the search API
uvicorn search_api:app --reload --port 8000
```

## Endpoints

### GET /search
Semantic search over crawled pages.

```bash
curl "http://localhost:8000/search?q=how+to+configure+nginx&k=5"
# Filter to internal pages only:
curl "http://localhost:8000/search?q=contact+page&external=false"
```

### POST /ask
RAG endpoint (stub). Returns a placeholder answer with search sources. LLM generation is currently disabled.

```bash
curl -X POST http://localhost:8000/ask \
  -H "Content-Type: application/json" \
  -d '{"question": "What are the installation requirements?", "k": 5}'
```

Response:
```json
{
  "question": "What are the installation requirements?",
  "answer": "According to the documentation...",
  "sources": [
    { "url": "...", "title": "...", "chunk": "...", "score": 0.91, "is_external": false }
  ]
}
```

### GET /ask/stream
Stub streaming endpoint. Returns a placeholder answer via SSE.

```bash
curl "http://localhost:8000/ask/stream?q=What+are+the+installation+requirements"
```

## Configuration

| File | What to change |
|---|---|
| `site_indexer/settings.py` | `DB_DSN`, crawl delay, concurrency |
| `embedder.py` | `MODEL_NAME`, `CHUNK_SIZE` |
| `search_api.py` | `DB_DSN`, `MODEL_NAME` |

## Schema

- `pages` — one row per crawled URL (url, title, text_content, content_hash, is_external, metadata)
- `page_chunks` — chunked text + 768-dim embedding vector per page
