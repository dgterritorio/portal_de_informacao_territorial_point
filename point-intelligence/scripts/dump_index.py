#!/usr/bin/env python3
"""
Dump the siteindex tables (pages + page_chunks) to a pg_dump custom-format file.

Usage:
    python dump_index.py [output_file]

    output_file  Path for the dump (default: siteindex_YYYYMMDD_HHMMSS.dump)

Environment:
    DB_CONTAINER  Docker container name running PostgreSQL
                  (default: point-intelligence-db)
    DB_USER       Database user   (default: indexer)
    DB_PASSWORD   Database password (default: indexer)
    DB_NAME       Database name   (default: siteindex)

How it works:
    pg_dump is executed *inside* the DB container via `docker exec` so the
    client version always matches the server version.  The dump is written to
    stdout and captured by this script, which writes it to the output file on
    the host — no host-side postgresql-client required.
"""

import os
import subprocess
import sys
from datetime import datetime

DB_CONTAINER = os.getenv("DB_CONTAINER", "point-intelligence-db")
DB_USER = os.getenv("DB_USER", "indexer")
DB_PASSWORD = os.getenv("DB_PASSWORD", "indexer")
DB_NAME = os.getenv("DB_NAME", "siteindex")

TABLES = ["pages", "page_chunks"]


def main() -> None:
    output = (
        sys.argv[1]
        if len(sys.argv) > 1
        else f"siteindex_{datetime.now().strftime('%Y%m%d_%H%M%S')}.dump"
    )

    table_args = []
    for t in TABLES:
        table_args += ["--table", t]

    # Run pg_dump inside the container; stream stdout to the output file on the host.
    # PGPASSWORD is passed as an env var so it never appears in the process list.
    cmd = [
        "docker", "exec",
        "--env", f"PGPASSWORD={DB_PASSWORD}",
        DB_CONTAINER,
        "pg_dump",
        "--format=custom",   # binary; supports selective restore + built-in compression
        "--no-owner",        # skip SET ROLE statements (owner may differ on restore)
        "--no-acl",          # skip GRANT / REVOKE
        *table_args,
        f"--username={DB_USER}",
        DB_NAME,
    ]

    print(f"Dumping tables {TABLES} → {output}")
    with open(output, "wb") as f:
        result = subprocess.run(cmd, stdout=f, stderr=sys.stderr)

    if result.returncode != 0:
        # Remove the (likely empty/corrupt) output file on failure
        try:
            os.remove(output)
        except OSError:
            pass
        print("ERROR: pg_dump failed.", file=sys.stderr)
        sys.exit(result.returncode)

    size = os.path.getsize(output)
    print(f"Done. {output}  ({size:,} bytes)")


if __name__ == "__main__":
    main()

