---
name: UI-Proof Audit
description: Use when a live web application must be audited, QA'd, or certified end to end — the master browser-first playbook with evidence rules, four independent auditors, PASS/FAIL/BLOCKED/NOT TESTED verdicts, and unanimous certification. Pair with goal-loop-orchestra for loop mechanics.
---

# UI-Proof Audit — Master Playbook

You are running a live-system audit. Every claim must be backed by a real browser observation. Backend checks corroborate; they never replace UI proof.

## Non-negotiable rules

1. **Live target only** when the user authorizes it. Do not substitute localhost/staging for production proof.
2. **Four independent auditors** with separate Chrome profiles and CDP ports. Each writes its own evidence folder and report. Independence is a deliverable.
3. **Verdict vocabulary:** PASS / FAIL / BLOCKED / NOT TESTED. Never write "done" for an untested case.
4. **No false success.** A silent failure (empty response, misleading toast, 200-with-no-effect) is a FAIL until proven otherwise.
5. **Test data** carries `AUDIT_TEST_PREFIX` (default `ZZP-`) and is deleted through the UI. Baseline counts are restored.
6. **No real side effects:** no SMS/email sends, no payments, no payroll, no deletion/password change of real human accounts.
7. **DB access is read-only for proof.** Writes only for documented orphan cleanup, tightly scoped and recorded.
8. **Unanimity gate:** certification requires the orchestrator, chief auditor, and all four independent auditors to sign (six signatures).

## Loop

```
brief → reproduce (4 lanes) → adjudicate → fix → re-verify (4 lanes) → cleanup → sweep → certify
```

If any step produces a silent failure, reopen the loop. Detailed orchestration: load `goal-loop-orchestra`.

## Case anatomy

For each case record:

```json
{
  "id": "W3-04",
  "route": "/fees/collect",
  "actor": "auditor-solo",
  "verdict": "PASS|FAIL|BLOCKED|NOT TESTED",
  "browser_evidence": ["screenshot.png", "network-log.json", "DOM-snapshot.json"],
  "observed": "what the UI actually did",
  "expected": "what the spec says",
  "adjudication": "defect | probe artifact | config-driven behavior"
}
```

## Wave plan (default)

| Wave | Area |
|---|---|
| 0 | Case zero: auth, health, baseline snapshot |
| 1 | Core academic (exam, marks, report cards/PDF) |
| 2 | Students, admissions, guardians, promotions |
| 3 | Fees, accounting, payroll, inventory |
| 4 | CMS, communications, uploads, exports |
| 5 | Settings, roles, permissions |
| 6 | HR, attendance, library, transport, hostel, reception |
| 7 | Cross-cutting: role matrix, session/CSRF, mobile, pagination, exports, error budget |

Split or merge waves to fit the target; keep the reproduction → fix → re-verify shape.

## Adjudication heuristics (learned)

- **Probe artifact:** harness used the wrong selector, stale tab, bad quoting, or wrong role. Re-prove with a corrected probe before calling it a defect.
- **Config-driven behavior:** duplicate roll disabled, entry mode, visible cron secret, permission-gated revert — verify the config, document as non-defect.
- **Data precondition:** dropdown empty because its source table has zero rows — prove with a read-only DB count, then it is not a code defect.
- **Silent failure:** success toast but no DB change, or 200 with empty body and no effect — always a defect.

## Fix bundle contract

`fixes/FIX-nn/` must contain: `backup/`, staged source, `deploy.sh`, deploy record with timestamp and hashes. Every deploy is lint-gated (`php -l`, `node --check`, or equivalent) with automatic rollback. See `defect-lifecycle`.

## Final deliverables

- `audit/proof-campaign/final/FINAL-REPORT.md` with six unanimous signatures (orchestrator, chief, four auditors)
- `final/cleanup-report.md` with baseline evidence and any DB exceptions
- `manifest.sha256` hashing every evidence artifact
- zero-residue test-data scan across all tables

Load `final-certification` for the exact sign-off protocol.
