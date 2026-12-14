---
name: Wave Campaign
description: Use when a large live-system audit must be split into tractable waves — briefs, route inventories, case owners, evidence folders, verdict discipline, fix waves, and per-wave closure criteria.
---

# Wave Campaign

## Layout

```
audit/proof-campaign/
├── 00-brief/
│   ├── CAMPAIGN-PLAN.md
│   ├── MENU-INVENTORY.md
│   └── WAVE-n-BRIEF.md / WAVE-n-FIX-BRIEF.md
├── wave-n/{solo,wiz,goldie,nova}/
├── wave-n-fix/{solo,wiz,goldie,nova}/
├── fixes/FIX-nn/
├── fixtures/
├── harness/
└── final/
```

## Brief template

An optional `wave-n/lead/` folder holds orchestrator spot-checks; it is not an independent auditor report and never signs a wave. Each `WAVE-n-BRIEF.md` states: objective; route list; actor/role; case IDs; data-prefix; baseline; safety restrictions; evidence folder; exit criteria (all cases PASS or adjudicated, zero silent failures, fresh-verify). For a fix wave, list FIX-nn and the exact cases each auditor must re-run.

## Route inventory

Derive from the app menu plus discovered links. Record one line per route: URL, method, actor, controls count, whether a write occurs. Sweep this inventory with `harness/sweep.js` and require zero flags.

## Verdict discipline

- Reproduce first; do not fix while reproducing.
- A case is PASS only after a **fresh re-navigate** verification.
- A case that cannot run because of a data precondition is BLOCKED with the DB count that proves the precondition.
- Every auditor writes a report even if all cases are BLOCKED.

## Wave closure

A wave closes when: all auditors have reports + manifests; all FAILs are either fixed and re-verified or formally adjudicated; test data is clean; and the chief auditor signs the wave. Carry unresolved items into the next wave explicitly — never silently drop them.
