---
name: Team Coordination
description: Use when launching and collecting the four independent auditor lanes — isolated profiles and CDP ports, evidence-first prompts, dead-session recovery, report checks, fresh-session re-verification, and independence.
---

# Team Coordination

## Lane ledger

Record for each auditor: name, CDP port, Chrome profile directory, login source (env/credman, never printed), evidence folder, session ID, status (running/reported/dead), report paths.

## Launch prompt contract

Every auditor launch must explicitly say:

1. The live target and assigned CDP port/profile.
2. "Create `<evidence folder>` FIRST".
3. The exact cases and verdict vocabulary.
4. "Write report.md, report.json, manifest.sha256; reply with verdicts."
5. Safety: no real sends/payments, prefix all test data, never print secrets, no code fixing.

## Independence

- Distinct browser profiles/ports; no shared cookies or tabs.
- Do not reveal other auditors' findings before a lane reports.
- Each auditor verifies each fix independently with a fresh session.

## Recovery

Provider/network failures happen. Check disk for evidence files rather than trusting the subagent's final text. If zero files, relaunch fresh with the same prompt and a new session ID. Log the failure as infrastructure, not as a test result. A missing report blocks certification.
