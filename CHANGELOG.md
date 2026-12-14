# Changelog

All notable changes to **ProofOrchestra** are documented here.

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
