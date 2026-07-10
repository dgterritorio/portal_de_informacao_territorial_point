#!/usr/bin/env python3
"""
Restore siteindex tables (pages + page_chunks) from a pg_dump custom-format file.

Usage:
    python restore_index.py <dump_file>

Environment:
    DB_CONTAINER  Docker container name running PostgreSQL
                  (default: point-intelligence-db)
    DB_USER       Database user     (default: indexer)
    DB_PASSWORD   Database password (default: indexer)
    DB_NAME       Database name     (default: siteindex)

WARNING: The existing contents of pages and page_chunks are DELETED before
         the restore begins. This is intentional — restoring into non-empty
         tables would cause primary-key / unique-constraint conflicts.

How it works:
    The dump file is streamed from the host into the container via
    `docker exec --interactive`, so pg_restore runs with the matching pg16
    client. No host-side postgresql-client required.
"""

import os
import subprocess
import sys

DB_CONTAINER = os.getenv("DB_CONTAINER", "point-intelligence-db")
DB_USER = os.getenv("DB_USER", "indexer")
DB_PASSWORD = os.getenv("DB_PASSWORD", "indexer")
DB_NAME = os.getenv("DB_NAME", "siteindex")


def truncate_tables() -> None:
    """Delete all existing rows and reset sequences before restore."""
    print("Truncating pages and page_chunks (CASCADE, RESTART IDENTITY)…")
    sql = "TRUNCATE page_chunks, pages RESTART IDENTITY CASCADE"
    cmd = [
        "docker", "exec",
        "--env", f"PGPASSWORD={DB_PASSWORD}",
        DB_CONTAINER,
        "psql",
        f"--username={DB_USER}",
        "--no-password",
        "--command", sql,
        DB_NAME,
    ]
    result = subprocess.run(cmd, stderr=sys.stderr)
    if result.returncode != 0:
        print("ERROR: failed to truncate tables.", file=sys.stderr)
        sys.exit(result.returncode)
    print("Tables cleared.")


def main() -> None:
    if len(sys.argv) < 2:
        print("Usage: python restore_index.py <dump_file>", file=sys.stderr)
        sys.exit(1)

    dump_file = sys.argv[1]
    if not os.path.isfile(dump_file):
        print(f"ERROR: file not found: {dump_file}", file=sys.stderr)
        sys.exit(1)

    truncate_tables()

    # Stream the dump file from the host into pg_restore running inside the container.
    cmd = [
        "docker", "exec",
        "--interactive",
        "--env", f"PGPASSWORD={DB_PASSWORD}",
        DB_CONTAINER,
        "pg_restore",
        "--data-only",      # schema already exists from init.sql; only restore rows
        "--no-owner",
        "--no-acl",
        f"--username={DB_USER}",
        f"--dbname={DB_NAME}",
        "--format=custom",  # tell pg_restore to expect custom binary format on stdin
        "-",                # read from stdin
    ]

    print(f"Restoring from {dump_file}…")
    with open(dump_file, "rb") as f:
        result = subprocess.run(cmd, stdin=f, stderr=sys.stderr)

    if result.returncode != 0:
        print("ERROR: pg_restore failed.", file=sys.stderr)
        sys.exit(result.returncode)

    print("Restore complete.")


if __name__ == "__main__":
    main()

