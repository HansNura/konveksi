#!/usr/bin/env bash
set -euo pipefail

: "${PGHOST:?PGHOST wajib}"
: "${PGDATABASE:?PGDATABASE wajib}"
: "${PGUSER:?PGUSER wajib}"

BACKUP_DIR="${BACKUP_DIR:-/backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
STAMP="$(date +%Y%m%d-%H%M%S)"
FILE="${BACKUP_DIR}/${PGDATABASE}-${STAMP}.dump"

mkdir -p "$BACKUP_DIR"
pg_dump -Fc -h "$PGHOST" -U "$PGUSER" -d "$PGDATABASE" -f "$FILE"

find "$BACKUP_DIR" -name "${PGDATABASE}-*.dump" -mtime "+${RETENTION_DAYS}" -delete

echo "backup: $FILE"
