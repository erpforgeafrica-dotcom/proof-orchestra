---
name: Claude Skill Optimizer
description:Use a Claude subagent to review, optimize, and develop OpenCode skills and agents — V2 compliance, description quality, permission collisions, evidence gates, and versioning. Use when building or improving this skill pack.
---

# Claude Skill Optimizer

OpenCode's configured Claude model (e.g. `openrouter/anthropic/claude-sonnet-5.5`) is well suited to critiquing and refining instruction files. Launch it as a subagent:

```text
Use the general subagent with model openrouter/anthropic/claude-sonnet-5.5.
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
