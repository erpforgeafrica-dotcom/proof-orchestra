---
name: Goal-Loop Orchestra
description: Use when a live-system audit must be driven as a looped multi-agent orchestra — orchestrator, five control roles, and four independent auditors — until unanimous six-signature certification. Not for single-lane testing or one-off audits.
---

# Goal-Loop Orchestra

## Role graph

```
orchestrator (primary)
 ├─ chief-auditor      adjudication + certification authority
 ├─ project-monitor    progress, evidence, blockers
 ├─ coordinator-manager wave plans, briefs, fix bundles, test-data lifecycle
 ├─ rule-enforcer      safety rails, lint gates, prefix, baseline
 ├─ team-coordinator   lanes (ports/profiles), report collection, independence
 └─ auditors: solo | wiz | goldie | nova
```

## The loop (repeat until certified)

1. **BRIEF** — `coordinator-manager` writes `00-brief/WAVE-n-BRIEF.md`: scope, routes, actor matrix, baseline, exit criteria.
2. **LAUNCH** — `orchestrator` assigns each auditor a CDP port + profile via `team-coordinator`. Auditors run in parallel child sessions with fresh context.
3. **COLLECT** — every auditor writes `report.md`, `report.json`, `evidence/`, `manifest.sha256`. `team-coordinator` checks the files actually exist on disk; a subagent that "completed" with zero files is **not** a report.
4. **ADJUDICATE** — `chief-auditor` classifies each FAIL as defect / probe artifact / config-driven. Probe artifacts get a corrected probe, not a fix.
5. **FIX** — `coordinator-manager` creates FIX-nn; `rule-enforcer` blocks deploy without backup + lint gate + hash record.
6. **RE-VERIFY** — the fix is proven by all four independent auditors, each with a **fresh** session on its own port. Never accept the fixer's own verification as sufficient.
7. **CLEANUP** — test data deleted via UI; `rule-enforcer` confirms zero prefix residue and baseline counts.
8. **SWEEP** — full-route sweep with zero HTTP/console/bad-request budget.
9. **CERTIFY** — six unanimous signatures (orchestrator, chief, four auditors). If any auditor is silent, unavailable, or dissenting, the goal is NOT met.

## Provider-failure handling

Subagents can die at launch or mid-run (network error, empty output). This is not a finding and not a pass.

- Check the evidence directory on disk, not just the subagent's text response.
- Relaunch with a fresh session ID; include an explicit instruction to create the evidence folder FIRST.
- Never count a silent subagent as a signature.

## Progress contract

The orchestrator must keep emitting short, factual progress updates while agents run. Do not go dormant. Report: what is running, what landed, what is blocking, what is next. Avoid polling loops; work on non-overlapping tasks and use completion notifications.

## Certification gate (hard)

```
CERTIFIED = orchestrator.certified
         AND chief.certified
         AND solo.certified
         AND wiz.certified
         AND goldie.certified
         AND nova.certified
         AND sweep.errors == 0
         AND prefix_residue == 0
         AND baseline_restored == true
```

Anything less is `IN PROGRESS`. Say so plainly.
