---
name: Claude Skill Optimizer
description: Use when OpenCode skills and agents need an independent reviewer-model quality pass — V2 frontmatter, description triggers, permission collisions, evidence gates, portability, and versioning. Use during skill-pack development, not during a live audit.
---

# Claude Skill Optimizer

Use the `general` reviewer subagent. A subagent uses its own configured model or inherits the parent session model; a prompt cannot select a model. Check with `opencode models` (or the `models` tool) whether a Claude model is configured, and either configure a dedicated reviewer agent with that model or accept the inherited model. Do not hard-code a provider/model that may be unavailable or out of credits; record any substitution in `CHANGELOG.md`. Launch the review as a subagent:

```text
Use the general subagent. State the configured reviewer model in the task text for traceability; do not assume the prompt can change it.
Task: review skills/ and agents/ in this repo for OpenCode V2 compliance
(docs: https://opencode.ai/docs/skills, https://opencode.ai/docs/agents),
weak descriptions that would not auto-advertise, overlapping role prompts,
missing evidence gates, and secret leakage. Patch in place. Verify with
scripts/verify-install.js. Update CHANGELOG.md.
```

## Optimization checklist

1. **Frontmatter:** every skill has `name` + `description`; IDs are lowercase kebab-case and match directory names; no deprecated V1 fields.
2. **Discoverability:** descriptions say when to use, not just what it is. Skills that should be opt-in set `metadata.opencode/autoinvoke: false`.
3. **Agent roles:** `mode` correct (`primary` for orchestrator, `subagent` for the rest); permissions prevent auditors from editing product code or launching unrelated agents; no overlapping authority between chief/coordinator/team-coordinator.
4. **Evidence gates:** every auditor prompt requires `report.md`, `report.json`, `evidence/`, `manifest.sha256`, and a fresh verification.
5. **Safety:** no secrets, no real side effects, prefix discipline, DB read-only rule.
6. **Portability:** paths use env vars, not a specific customer's host/IP.
7. **Verification:** run `node scripts/verify-install.js`, re-read patched files, and re-run the install scripts in a scratch project.

## Versioning

Bump `CHANGELOG.md` with the date, changed files, and rationale. Keep skills backward-compatible where possible; a renamed skill ID breaks `@id` references.
