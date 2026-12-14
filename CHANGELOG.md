# Changelog

All notable changes to **ProofOrchestra** are documented here.

## 1.1.1 — 2026-12-14

Professional definition review against the current OpenCode V2 skills/agents docs.

- All 27 frontmatter descriptions rewritten as third-person, trigger-first (`Use when ...`) summaries with explicit scope; fixed three invalid YAML mappings (`description:Use` with no separating space).
- Corrected post-Nova inconsistencies: four independent auditors for reproduction, fix re-verification, and the six-signature unanimity gate (orchestrator + chief + four auditors).
- Added a broad `edit: * deny` rule before `audit/**` exceptions for coordinator-manager and team-coordinator; they can no longer modify product code.
- Replaced the unverified Playwright MCP URL with the official local stdio package and documented lane isolation; added `AUDIT_CDP_D` for Nova.
- Claude review lane is now resolved from `opencode models` instead of a hard-coded, unfunded model ID.
- `verify-install.js` now enforces YAML spacing, trigger phrases, permission breadth, signature/lane consistency, forbidden setup URLs, and optionally that an installed copy is current and not nested (`PROOF_INSTALL_ROOT`).
- Fixed installer idempotency: all three installers now replace each managed skill directory instead of nesting `<id>/<id>` on repeat runs.
- Corrected README section numbering, PowerShell verification command, and plugin path resolution.
- Hardened permissions: broad `edit`/`subagent` denies now precede exceptions, every agent has a broad `shell` rule, orchestrator cannot edit product code, and coordinator-manager cannot deploy without approval.
- Removed non-standard `skills:` agent frontmatter keys and the deploy skill from Wiz; deduplicated Nova lanes and clarified the orchestrator spot-check lane.
- Playwright MCP setup now documents one isolated server per auditor lane; Goldie and Nova name their lane servers.
- Clarified that prompt text cannot select a subagent model; the Claude review lane now states this explicitly.

### Verification audit

- Fixed a syntax error in `harness/evidence.js` (`for` used as an arrow-function body) that prevented manifest, tamper, secret-scan, and byte-check helpers from loading.
- Added `scripts/selftest.js` covering clean manifest verification, tamper detection, secret detection, and PDF/CSV byte checks.
- `verify-install.js` now parses every JavaScript file with `node --check` and runs the evidence self-test, so a broken harness cannot ship again.
- Validated the verifier with a negative fixture: invalid YAML, a missing permission deny, and a stale auditor count were all detected (exit 1).
- Removed a `: ` sequence from the `ui-proof-audit` description that made it an invalid unquoted YAML scalar; `verify-install.js` now rejects `: ` and ` #` in any description.

## 1.1.0 — 2026-12-14

Added **Mission Control**, a unique local UI for the campaign state: Certification Door (unanimity seal), live role graph, wave verdict heatmap, Proof Wall (in-browser SHA-256 re-verification of evidence against manifests), security-proof panel, FIX timeline, and cleanup/baseline view.

- New skill `ui-ux-craft` and a design pass grounded in `mobile-usability-hci`.
- Zero dependencies, loopback-only bind, strict CSP, GET-only read surface, optional token gate, no external requests.
- Path-traversal guard verified (403), browser self-test verified: 80/80 hashes, zero console errors, mobile 390×844 with zero horizontal overflow.
- Server state build optimised from 4.8s to 0.4s by targeted manifest discovery.

## 1.0.0 — 2026-12-14

Initial public release (branded as ProofOrchestra — "Browser proof or it didn't happen"). Distills a completed live full-system UI audit (170 routes, 16 fixes, four unanimous signatures, zero residue) into a reusable OpenCode V2 package.

- **16 skills** — master playbook, looped orchestra, browser CDP/Playwright proof, DB corroboration, data discipline, evidence chain, defect lifecycle, wave campaign, role/security, mobile HCI, forms/uploads/exports, certification, rule enforcement, team coordination, Claude optimizer.
- **10 agents** — orchestrator, chief auditor, project monitor, coordinator-manager, rule enforcer, team coordinator, and four independent auditors (Solo functional, Wiz adversarial, Goldie evidence, Nova HCI).
- **Harness** — dependency-free CDP client, zero-budget route sweep, evidence manifest/verification/secret-scan/byte-check helpers, read-only DB bridge.
- **Templates** — campaign plan, wave brief, fix brief, wave report, deploy script, final report.
- **MCP examples** — Playwright, craft-anything, local read-only DB bridge.
- **Plugin** — `ui-proof-guard` registering `/ui-proof-check` (valid V2 `@opencode/plugin` API).
- **Installers** — global, project-local ("solo"), bash and PowerShell, plus `verify-install.js`.

### Review pass

Optimized with a Claude subagent review (`cantrust/claude-haiku-5.5`; the OpenRouter Claude key was out of credits). Applied: orchestrator can now launch all four auditors; all four auditors can write their own `audit/**` reports (permission order corrected); agent descriptions now state when to use them; PowerShell installers resolved the repo root correctly. Claude also suggested kebab-case frontmatter `name` values; per the V2 skills docs `name` is a display label and the path-derived ID is what matters, so those were intentionally left human-readable.
