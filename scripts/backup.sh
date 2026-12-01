#!/usr/bin/env bash
#
# CID adatbázis mentés. Használat éles/VPS környezetben:
#   DATABASE_URL="postgres://..." BACKUP_DIR=/var/backups/cid ./scripts/backup.sh
#
# Kell hozzá: pg_dump (postgresql-client). A mentés tömörített, egyetlen
# fájlba kerül, és a RETENTION_DAYS-nál régebbieket törli.

set -euo pipefail

: "${DATABASE_URL:?Hiányzó DATABASE_URL környezeti változó}"

BACKUP_DIR="${BACKUP_DIR:-./backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
TARGET="${BACKUP_DIR}/cid-${STAMP}.dump"

mkdir -p "${BACKUP_DIR}"

echo "Mentés készül: ${TARGET}.gz"
pg_dump \
  --dbname="${DATABASE_URL}" \
  --format=custom \
  --no-owner \
  --no-privileges \
  --file="${TARGET}"

gzip -f "${TARGET}"

# Régi mentések törlése (a visszaállítási teszthez legalább egy maradjon).
find "${BACKUP_DIR}" -maxdepth 1 -type f -name 'cid-*.dump.gz' \
  -mtime "+${RETENTION_DAYS}" -delete

echo "Kész: ${TARGET}.gz"
