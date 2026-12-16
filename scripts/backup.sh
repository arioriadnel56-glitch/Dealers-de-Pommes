#!/usr/bin/env bash
# Sauvegarde PostgreSQL au format compressé. Usage : npm run backup  (DATABASE_URL requis)
# Planification conseillée (cron, chaque nuit) : 0 3 * * * cd /chemin/du/projet && npm run backup
set -euo pipefail
: "${DATABASE_URL:?DATABASE_URL est requis}"
DIR="${BACKUP_DIR:-backups}"; KEEP="${BACKUP_KEEP_DAYS:-14}"
mkdir -p "$DIR"
FILE="$DIR/dealers-$(date -u +%Y%m%d-%H%M%S).dump"
pg_dump --format=custom --no-owner --dbname="$DATABASE_URL" --file="$FILE"
find "$DIR" -name 'dealers-*.dump' -mtime +"$KEEP" -delete
echo "Sauvegarde créée : $FILE"
echo "Restauration : pg_restore --clean --if-exists --no-owner --dbname=\"\$DATABASE_URL\" $FILE"
