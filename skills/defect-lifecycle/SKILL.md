---
name: Defect Lifecycle
description: Use when a reproduced FAIL becomes a FIX-nn — staged backup, lint-gated deploy with strictly increasing stamps, independent fresh-session re-verification, and rollback readiness. Use for live-system campaigns, not for adjudicated non-defects.
---

# Defect Lifecycle

## Naming

`FIX-nn` with a deploy stamp like `20261213-080000`. Stamps must strictly increase.

## Bundle contract

```
fixes/FIX-nn/
├── backup/                    original file(s), byte-identical pre-deploy
├── staged source              exact file(s) to deploy
├── deploy.sh                  backup → lint gate → copy → verify → hash record
└── deploy-record              stamp, pre/post SHA-256, lint output
```

## Deploy script pattern

```bash
set -euo pipefail
TS="${1:?usage: deploy.sh <timestamp>}"
SITE="$HOME/target"          # map from AUDIT_*
STAGE="$HOME/stage/FIX-nn"
BACKUP="$HOME/deploy_backup/$TS"
F='path/to/file'
mkdir -p "$BACKUP/$(dirname "$F")"
cp -p "$SITE/$F" "$BACKUP/$F"
(cd "$SITE" && sha256sum "$F" > "$BACKUP/PRE-DEPLOY.sha256")
cp "$STAGE/$F" "$SITE/$F"
php -l "$SITE/$F" || { cp -p "$BACKUP/$F" "$SITE/$F"; exit 1; }   # or node --check / build
(cd "$SITE" && sha256sum "$F" > "$BACKUP/DEPLOYED.sha256")
echo "DEPLOYED_OK $TS"
```

## Stages

1. **Reproduce** — a FAIL with browser evidence, not a suspicion.
2. **Root cause** — read code/config; explain the mechanism.
3. **Patch locally** — minimal change; keep style consistent.
4. **Stage + backup + lint** — never deploy without all three.
5. **Deploy live** with a stamp; record hashes.
6. **Verify live in a browser** by the fixer.
7. **Independent re-verify** by all four auditors, each in a fresh session.
8. **Close** only when the orchestrator, chief auditor, and all four auditors agree. If verification fails: rollback from `backup/` and reopen.

## Fix types that are NOT defects

Config-driven behavior, permission-gated actions, and empty data preconditions should be documented as adjudications, not patched. Do not "fix" correct behavior to make a test green.
