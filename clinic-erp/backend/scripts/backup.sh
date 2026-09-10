#!/usr/bin/env bash
# Nightly PostgreSQL backup for the Clinic ERP.
#
# Cron example (2:00 AM daily):
#   0 2 * * * /path/to/clinic-erp/backend/scripts/backup.sh >> /var/log/clinic-erp-backup.log 2>&1
#
# Requires: pg_dump, aws-cli (or azcopy for Azure) configured with credentials
# that only have write access to the backup bucket.

set -euo pipefail

# ---- Configuration (override via environment or a .env.backup file) ----
DB_URL="${DATABASE_URL:?DATABASE_URL is not set}"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/clinic-erp}"
RETENTION_DAYS="${RETENTION_DAYS:-30}"
S3_BUCKET="${BACKUP_S3_BUCKET:-}"   # e.g. s3://clinic-erp-backups
TIMESTAMP="$(date +%Y-%m-%d_%H-%M-%S)"
FILENAME="clinic_erp_${TIMESTAMP}.dump"

mkdir -p "$BACKUP_DIR"

echo "[$(date)] Starting backup -> ${BACKUP_DIR}/${FILENAME}"
pg_dump "$DB_URL" --format=custom --compress=9 --file="${BACKUP_DIR}/${FILENAME}"

if [ -n "$S3_BUCKET" ]; then
  echo "[$(date)] Uploading to ${S3_BUCKET}"
  aws s3 cp "${BACKUP_DIR}/${FILENAME}" "${S3_BUCKET}/${FILENAME}" --sse AES256
fi

echo "[$(date)] Pruning local backups older than ${RETENTION_DAYS} days"
find "$BACKUP_DIR" -name "clinic_erp_*.dump" -mtime "+${RETENTION_DAYS}" -delete

echo "[$(date)] Backup complete."

# --- Restore reminder (run this manually on a scratch DB weekly!) ---
# pg_restore --clean --if-exists --dbname="$DATABASE_URL" "${BACKUP_DIR}/${FILENAME}"
