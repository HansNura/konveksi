#!/usr/bin/env bash
set -euo pipefail

: "${1:?Pemakaian: restore-db.sh <file.dump>}"
: "${PGHOST:?PGHOST wajib}"
: "${PGDATABASE:?PGDATABASE wajib}"
: "${PGUSER:?PGUSER wajib}"

if [ "${CONFIRM_RESTORE:-}" != "yes" ]; then
    echo "Set CONFIRM_RESTORE=yes untuk menimpa database ${PGDATABASE}."
    exit 1
fi

pg_restore --clean --if-exists --no-owner --no-privileges \
    -h "$PGHOST" -U "$PGUSER" -d "$PGDATABASE" "$1"

echo "restore selesai: $PGDATABASE"
