#!/bin/bash
# FIX-nn deploy template. Adapt SITE/STAGE/F/lint command. Stamp must strictly increase.
set -euo pipefail
TS="${1:?usage: deploy.sh <timestamp>}"
SITE="${AUDIT_SITE:-$HOME/public_html}"
STAGE="${AUDIT_STAGE:-$HOME/lf_stage/FIX-nn}"
BACKUP="${AUDIT_BACKUP_ROOT:-$HOME/lf_deploy_backup}/$TS"
F='application/path/to/File.php'
mkdir -p "$BACKUP/$(dirname "$F")"
cp -p "$SITE/$F" "$BACKUP/$F"
(cd "$SITE" && sha256sum "$F" > "$BACKUP/PRE-DEPLOY.sha256")
cp "$STAGE/$F" "$SITE/$F"
# Choose the lint command for the stack:
php -l "$SITE/$F" || { cp -p "$BACKUP/$F" "$SITE/$F"; exit 1; }
# node --check "$SITE/$F" || { cp -p "$BACKUP/$F" "$SITE/$F"; exit 1; }
(cd "$SITE" && sha256sum "$F" > "$BACKUP/DEPLOYED.sha256")
echo "DEPLOYED_OK $TS"
