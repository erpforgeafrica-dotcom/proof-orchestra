---
name: Final Certification
description:Assemble the four-signature final certification report — sweep results, fix ledger, cleanup/baseline proof, adjudications, and the unanimity gate. Use only when all auditors have reported.
---

# Final Certification

## Preconditions (all required)

1. Every wave has auditor reports + manifests on disk.
2. Every FAIL is fixed+re-verified or formally adjudicated with evidence.
3. Full-route sweep: zero HTTP errors, zero JS exceptions, zero console errors, zero bad requests.
4. Prefix residue: zero across all tables (full `information_schema` text-column scan).
5. Baseline restored and recorded.
6. Three non-Lead auditors have each signed **fresh** verification of the last fixes.

## Report structure

```markdown
# <System> Full-System UI Audit — Final Certification
Scope + method (live URL, 4 auditors, isolated profiles/ports, browser evidence only)
Wave ledger (area → verdict)
Defect ledger (FIX-nn → defect → verification)
Cross-cutting proof (sweep, mobile, injection, CSRF, 404, exports)
Final cleanup (residue scan, baseline, DB exceptions with justification)
Known adjudications (config-driven, probe artifacts, data preconditions, flakes)
Signatures (Lead + Solo + Wiz + Goldie)
Final state: CERTIFIED LIVE-READY | IN PROGRESS
```

## Gate

Write `CERTIFIED` only if every signature is present. If one auditor is silent, unavailable, or dissenting, write `IN PROGRESS` and name the missing signature. Never infer a signature from an earlier wave.

## After certification

- Generate `manifest.sha256` for `final/`.
- Re-run the prefix scan after any last-minute test data (auditors often create disposable records during final sign-off).
- Publish the report path to the user with a short factual summary — no claim beyond the evidence.
