# ProofOrchestra Mission Control

A local, zero-dependency UI that turns a proof-campaign directory into a live, visual certification console.

> **Browser proof or it didn't happen.**

## Run

```bash
# PowerShell
$env:PROOF_ROOT = "C:\path\to\audit\proof-campaign"
$env:PROOF_DASH_PORT = "8791"          # optional, default 8787
node dashboard/server.js
```

```bash
# macOS / Linux
PROOF_ROOT=/path/to/audit/proof-campaign PROOF_DASH_PORT=8791 node dashboard/server.js
```

Open `http://127.0.0.1:<port>`. Optional hardening: set `PROOF_DASH_TOKEN` — every request then requires header `x-proof-token: <token>`.

## What it shows

| Section | What makes it unique |
|---|---|
| **Certification Door** | A seal that only opens when signatures + sweep + residue + baseline gates all pass. There is no UI control that can force it open. |
| **Live Role Graph** | Orchestrator → control roles → four auditors, with status derived from report files actually present on disk. |
| **Wave Verdict Heatmap** | PASS / FAIL / BLOCKED / NOT TESTED counts per wave and auditor, read from `report.json`. Missing reports show `—`, never a fake pass. |
| **Proof Wall** | Every evidence file is re-hashed in the browser with Web Crypto SHA-256 against `manifest.sha256`. Green = verified, red = broken/missing, amber = secret-scrub hit. Broken hashes break the chain ribbon visually. |
| **Security Proof** | CSRF, role/denial, injection, 404, and export verdict counts from auditor reports. |
| **FIX Timeline** | Deploy bundles and whether a deploy record exists. |
| **Cleanup & Baseline** | Residue status and recorded baseline counts. |

## Interaction

- `Re-verify proof` or press **R** to re-hash every evidence card.
- Filter chips: All / Verified / Broken / Scrub hit.
- Refresh is read-only: the dashboard never writes to the campaign.

## Security proof (what was actually tested)

| Control | Result |
|---|---|
| Bind address | `127.0.0.1` only (`0.0.0.0` never used) |
| Content-Security-Policy | `default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'` |
| Path traversal | `GET /api/evidence?file=..%2F..%2F..%2Fetc%2Fpasswd` → **403** |
| Write methods | Non-GET requests → **405** (read-only surface) |
| External requests | None — no CDN, no remote fonts, no telemetry |
| Untrusted text | DOM `textContent` only; no `innerHTML`, no `eval` |
| Secrets | No credentials, tokens, cookies, or login files are read or served |
| Browser self-test | 80/80 evidence hashes verified, 0 console errors, mobile `scrollWidth == clientWidth == 390`, primary action visible |

Run the self-test yourself:

```bash
CDP_PORT=9222 PROOF_DASH_URL=http://127.0.0.1:8791 node dashboard/verify-dashboard.js
```

It writes screenshots + `self-test.json` into `dashboard/self-test-shots/` (gitignored).

## Design basis

Built against the `ui-ux-craft` skill: one signature element (the seal + hash-chain ribbon) repeated in header, door, and evidence; all five interaction states written; semantic markup and visible focus rings; ≥44px touch targets; `prefers-reduced-motion` and `prefers-contrast` support; no colour-only meaning.
