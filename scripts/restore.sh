#!/usr/bin/env bash
#
# CID adatbázis visszaállítás. Mindig staging/teszt adatbázison próbáld először!
#   DATABASE_URL="postgres://..." ./scripts/restore.sh backups/cid-20261201T030000Z.dump.gz
#
# A pg_restore --clean --if-exists eldobja a meglévő objektumokat, ezért
# éles adatbázison csak jóváhagyott karbantartási ablakban futtasd.

set -euo pipefail

ARCHIVE="${1:?Használat: scripts/restore.sh <mentes.dump.gz>}"
: "${DATABASE_URL:?Hiányzó DATABASE_URL környezeti változó}"

TEMP_FILE=""

cleanup() {
  if [[ -n "${TEMP_FILE}" ]]; then
    rm -f "${TEMP_FILE}"
  fi
}
trap cleanup EXIT

if [[ "${ARCHIVE}" == *.gz ]]; then
  TEMP_FILE="$(mktemp)"
  gunzip -c "${ARCHIVE}" > "${TEMP_FILE}"
  SOURCE="${TEMP_FILE}"
else
  SOURCE="${ARCHIVE}"
fi

echo "Visszaállítás: ${ARCHIVE}"
pg_restore \
  --dbname="${DATABASE_URL}" \
  --clean \
  --if-exists \
  --no-owner \
  --no-privileges \
  "${SOURCE}"

echo "Visszaállítás kész. Ellenőrizd: npm run db:check"
