---
name: SSH DB Corroboration
description: Use when read-only database queries over SSH are needed to corroborate UI observations, prove data preconditions, find prefixed orphans, or verify zero-residue cleanup. Never use DB state as a substitute for browser proof.
---

# SSH DB Corroboration

## Access pattern

Read credentials from environment/credential manager — never print them:

```powershell
$q = "SELECT COUNT(*) FROM student;"
$q | ssh -p $env:AUDIT_SSH_PORT -i $env:AUDIT_SSH_KEY -o BatchMode=yes `
  "$env:AUDIT_SSH_USER@$env:AUDIT_SSH_HOST `"mysql --defaults-file=$env:AUDIT_DB_CNF $env:AUDIT_DB -N -B`""
```

Prefer piping the SQL over `ssh ... "mysql ... -e"` when quoting gets fragile (PowerShell + nested bash quoting is a known failure mode).

## When to query

- **Confirm a create/delete actually persisted** after the UI shows a success toast.
- **Explain an empty dropdown:** count rows in its source table (e.g. `SELECT COUNT(*) FROM timetable_class`). Zero rows = data precondition, not a code defect.
- **Find orphans:** rows whose parent no longer exists (e.g. bank rows with no staff). Use `NOT IN (SELECT id FROM parent_table)`.
- **Baseline + residue:** count core tables before and after; scan all text columns for the test prefix.

## Full-table prefix scan

Generate `SELECT 'table', COUNT(*) FROM table WHERE col1 LIKE '%ZZP%' OR ...` from `information_schema.columns` for every text column of every base table. Save the generated SQL as evidence, run it against the live DB, and require zero non-zero rows. Filter carefully: a grep for `|0$` will not match tab-separated `table\t0` output.

## Rules

- SELECT / SHOW / DESCRIBE only for proof.
- Any DELETE must be: documented exception, tightly scoped with the prefix + orphan guard, and recorded in the cleanup report.
- Corroboration can only downgrade a UI claim (FAIL), never upgrade BLOCKED/NOT TESTED to PASS.
- Never include credentials, connection strings, or customer rows in evidence files.
