---
name: Evidence Chain
description: Use when an audit or test run must be defensible to a third party — per-auditor folders, case reports, categorized browser evidence, SHA-256 manifests, secret scrubbing, and byte-checked exports with explicit verdict semantics.
---

# Evidence Chain

## Per-auditor folder

```
wave-N/<auditor>/
├── report.md            human verdicts + limitations
├── report.json          machine-readable cases
├── evidence/            screenshots, DOM snapshots, network logs, downloads
├── manifest.sha256      hash of every file except the manifest itself
└── scripts/             probes used (retain them; they are part of the proof)
```

## Manifest generation

```powershell
Get-ChildItem -Recurse -File | Where-Object { $_.Name -ne 'manifest.sha256' } |
  Sort-Object FullName |
  ForEach-Object { '{0}  {1}' -f (Get-FileHash $_.FullName -Algorithm SHA256).Hash.ToLower(), $_.RelativePath } |
  Set-Content manifest.sha256 -Encoding UTF8
```

Re-hash after every change and report the entry count. A manifest that does not match the files is not evidence.

## Rules

- **Screenshot the actual state**, not a prepared fixture. Include the URL bar context when it matters (redirect/denial cases).
- **Fresh re-navigate** before declaring a record present/absent.
- **Disclose superseded attempts.** If your first probe was wrong (bad selector, wrong role, stale login), keep it and explain why the corrected probe is authoritative. Hiding it destroys credibility.
- **Scrub secrets.** Run a token scan over deliverables; redact CSRF values, passwords, API keys, session cookies. A captured CSRF value in evidence is a reporting defect even if the test passed.
- **Byte-check exports:** `%PDF` for PDF, `PK` for XLSX, text for CSV, nonzero size, SHA-256 recorded.
- **No zero-file "completion":** an agent that died before writing evidence is not a signature.

## Verdict semantics

| Verdict | Meaning |
|---|---|
| PASS | Observed in a real browser, fresh-verified |
| FAIL | Observed defect with reproducible evidence |
| BLOCKED | External precondition (no data, no credential) prevents the test |
| NOT TESTED | Not attempted — must be stated, never implied as pass |
