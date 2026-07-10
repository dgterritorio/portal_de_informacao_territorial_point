FROM python:3.12-slim

WORKDIR /app

# System deps for psycopg2, lxml, and Scrapy
RUN apt-get clean && \
    rm -rf /var/lib/apt/lists/* /var/cache/apt/archives/* && \
    apt-get update && \
    apt-get install -y --no-install-recommends \
        gcc libpq-dev libxml2-dev libxslt1-dev zlib1g-dev && \
    apt-get clean && \
    rm -rf /var/lib/apt/lists/* /var/cache/apt/archives/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# ── pre-download embedding model at build time ───────────────────────────────
ARG EMBEDDING_MODEL_ARG=intfloat/multilingual-e5-base
RUN python -c "\
from sentence_transformers import SentenceTransformer; \
SentenceTransformer('${EMBEDDING_MODEL_ARG}')"

COPY . .

ENV DB_DSN="postgresql://indexer:indexer@point-intelligence-db:5432/siteindex" \
    START_URL="https://www.dgterritorio.gov.pt" \
    ALLOWED_DOMAIN="dgterritorio.gov.pt" \
    FOLLOW_EXTERNAL="False" \
    EXTERNAL_MAX_DEPTH="1" \
    CRAWL_LOG_LEVEL="INFO" \
    EMBEDDING_MODEL="intfloat/multilingual-e5-base" \
    CHUNK_SIZE="700" \
    INTELLIGENCE_INTERNAL_KEY=""

EXPOSE 8000

CMD ["uvicorn", "service:app", "--host", "0.0.0.0", "--port", "8000"]

