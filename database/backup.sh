#!/usr/bin/env bash
# PostgreSQL backup script
# Usage: ./database/backup.sh

set -euo pipefail

DATABASE_URL="${DATABASE_URL:-}"
if [ -z "$DATABASE_URL" ]; then
  echo "Set DATABASE_URL environment variable"
  exit 1
fi

TIMESTAMP=$(date +%Y%m%d_%H%M%S)
OUT_DIR="$(dirname "$0")/backups"
mkdir -p "$OUT_DIR"
OUT_FILE="$OUT_DIR/fems_backup_${TIMESTAMP}.sql"

pg_dump "$DATABASE_URL" -f "$OUT_FILE" --no-owner --no-acl
echo "Backup saved to $OUT_FILE"
