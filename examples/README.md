# Examples

This directory is intentionally documentation-only. No real audit artifacts are shipped:

- no customer URLs, host IPs, or database names
- no credentials, API keys, cookies, CSRF tokens, or login payloads
- no screenshots from a production system
- no real person's records

Use `../templates/` to start a new campaign and `../harness/` to drive evidence collection. Generated evidence belongs in the target project's `audit/` directory and should be gitignored (`../.gitignore` covers `**/evidence/` and `**/proof-campaign/`).

If you want to contribute a sanitized example (e.g. a fake report showing the expected shape), strip all identifiers and add it here with a `sample-` prefix.
