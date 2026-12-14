# ProofOrchestra

```
 ____  ____   __   __  ____   ___   __  ___ ___   ____   ___ _____ ____
|  _ \|  _ \  \ \ / / |  _ \ / _ \ / / |_ _/ _ \ |  _ \ / _ \_   _|  _ \
| |_) | |_) |  \ V /  | |_) | | | | /   | | | | || |_) | | | || | | |_) |
|  __/|  __/    | |   |  __/| |_| |/    | | |_| ||  __/| |_| || | |  _ <
|_|   |_|       |_|   |_|    \___/|    |___\___/ |_|    \___/ |_| |_| \_\
```

**Browser proof or it didn't happen.**

ProofOrchestra is a production-tested, browser-first software testing system for OpenCode. It packages the methodology used to audit a live 170-route enterprise web application to unanimous certification: **one looped orchestra — the orchestrator, five control roles, and four independent auditors**, all producing UI evidence — not backend claims.

- ✅ Browser proof for every claim (Chromium via CDP or Playwright MCP)
- ✅ Reproduce → FIX → independently re-verify → certify loop
- ✅ Independent auditors with isolated Chrome profiles / CDP ports
- ✅ Evidence chain: screenshots, hashes, manifests, signed reports
- ✅ Test-data discipline: unique prefix, UI deletion, baseline restoration
- ✅ Safety rails: no real sends/payments, read-only DB corroboration
- ✅ Ships as OpenCode **skills**, **agents**, **MCP config**, a **plugin**, **harness scripts**, and **templates**

> No credentials, API keys, host IPs, or customer data are included. Everything sensitive is read from environment variables at runtime.

---

## 1. Architecture

```
                         ┌──────────────────────────┐
                         │      orchestrator        │  primary — owns the goal loop
                         └────────────┬─────────────┘
                                      │ launches / collects
        ┌──────────────┬──────────────┼──────────────┬──────────────┬──────────────┐
        ▼              ▼              ▼              ▼              ▼              ▼
 chief-auditor   project-monitor  coordinator-    rule-enforcer  team-coordinator  (loop gate)
   adjudicate      progress/       manager                        lanes/ports
   + certify       evidence        waves/data
                                      │
                     ┌────────────────┼────────────────┐
                     ▼                ▼                ▼                ▼
              auditor-solo     auditor-wiz     auditor-goldie   auditor-nova
              functional/CRUD  adversarial/    evidence/        HCI/usability/
                               security        exports          accessibility
```

**Roles**

| Role | Agent ID | Job |
|---|---|---|
| Orchestrator | `orchestrator` | Runs the goal loop; launches every other agent; never accepts "done" without unanimous signatures |
| Chief auditor | `chief-auditor` | Adjudicates defect vs probe artifact vs config-driven behavior; final certification authority |
| Project monitor | `project-monitor` | Tracks wave status, evidence coverage, blockers, and stale agents |
| Coordinator & manager | `coordinator-manager` | Owns wave plans, briefs, test-data lifecycle, and fix bundles |
| Rule enforcer | `rule-enforcer` | Blocks real sends/payments, unprefixed data, missing evidence, unlinted deploys |
| Team coordinator | `team-coordinator` | Assigns CDP ports/profiles, collects reports, maintains independence |
| Auditor — Solo | `auditor-solo` | Functional CRUD, forms, role matrix, pagination |
| Auditor — Wiz | `auditor-wiz` | Adversarial: CSRF, sessions, injection, denial, edge cases |
| Auditor — Goldie | `auditor-goldie` | Evidence rigor: exports byte-checks, manifests, fresh-verify |
| Auditor — Nova | `auditor-nova` | HCI/usability: mobile, accessibility, error surfaces, flows |

---

## 2. Install

### 2.1 Clone

```bash
git clone https://github.com/erpforgeafrica-dotcom/proof-orchestra.git
cd proof-orchestra
```

### 2.2 Global install (all OpenCode projects)

Copy the skills and agents into your global OpenCode config:

```powershell
# Windows (PowerShell)
.\scripts\install-global.ps1
```

```bash
# macOS / Linux
bash scripts/install.sh global
```

This writes:

```
~/.config/opencode/skills/<skill-id>/SKILL.md
~/.config/opencode/agents/<role>.md
```

### 2.3 Solo / project-local install (one project only)

```powershell
.\scripts\install-project.ps1 -ProjectDir "C:\path\to\your\project"
```

```bash
bash scripts/install.sh project /path/to/your/project
```

This writes `.opencode/skills/` and `.opencode/agents/` inside that project. Project-local definitions take precedence over global ones — safe to install both.

### 2.4 Verify

```bash
node scripts/verify-install.js          # strict frontmatter, triggers, permissions, JS syntax, consistency
node scripts/selftest.js                 # evidence helpers: manifest, tamper detection, secret scan, byte check
# PowerShell: $env:PROOF_INSTALL_ROOT = "$HOME\.config\opencode"
PROOF_INSTALL_ROOT=~/.config/opencode node scripts/verify-install.js  # installed copy current, not nested
opencode mcp list                        # MCP servers connected
```

Then in OpenCode: **`/reload`** (config changes apply live; a restart is not required).

---

## 3. Plugins, tools and MCP servers

### 3.1 MCP servers (installed with the CLI so unrelated config is preserved)

```bash
# Browser automation with the official Playwright MCP
opencode mcp add playwright --global -- npx -y @playwright/mcp@latest
# Global server = single-operator use only. For parallel auditors, start one server
# per lane with --port/--user-data-dir and register playwright-goldie / playwright-nova.

# Reverse-engineering / shipped-software investigation
opencode mcp add craft-anything --global --url <your-craft-anything-endpoint>

opencode mcp list
```

If `mcp list` reports a server needs sign-in, run `/mcps`, select it, and authenticate interactively. For header-based auth use `{env:MCP_API_KEY}` — never inline a key. See `mcp/examples.jsonc` for config shapes and alternatives (local stdio CDP bridge, craft-anything).

### 3.2 Built-in tools this system uses

| Tool | Used for |
|---|---|
| `subagent` | Launching the five control subagents + four auditors in isolated child sessions |
| `skill` | Loading the methodology skills on demand |
| `shell` / `edit` / `write` / `read` | Harness execution, fix bundles, reports |
| `webfetch` | Authoritative OpenCode docs |
| CDP / Playwright MCP | Real-browser interaction and screenshots |
| `tools.opencode.*` in Code Mode | Session/worktree management |

### 3.3 Included plugin

`plugins/ui-proof-guard/` is a local OpenCode plugin (valid V2 `@opencode/plugin` API) that registers the `/ui-proof-check` command and a durable "loaded" marker. Load it by adding to `opencode.json(c)`. Relative paths resolve from the **config file**, so a global config needs an absolute path (or copy the plugin to `~/.config/opencode/plugins/ui-proof-guard`):

```jsonc
{
  "plugins": [{ "package": "/absolute/path/to/proof-orchestra/plugins/ui-proof-guard", "options": { "strict": true } }]
}
```

---

## 4. Calling the system

Once installed, talk to the orchestrator:

```text
Use the orchestrator agent. Audit https://example.com live with the ui-proof-audit skill.
Wave 1: exam + marksheet. Launch all four auditors on separate CDP ports.
Do not report done until all six signatures (orchestrator, chief, four auditors) are unanimous.
```

Or load a skill directly: `@ui-proof-audit`, `@goal-loop-orchestra`, `@browser-cdp-proof`, `@final-certification`.

Or launch one auditor:

```text
Use the auditor-wiz subagent with skills browser-cdp-proof and role-matrix-security.
Probe /role/edit/1 as a plain admin on CDP port 9224. Screenshot the result.
```

---

## 5. Skills catalog

| Skill ID | Purpose |
|---|---|
| `ui-proof-audit` | **Master** methodology — the full campaign playbook |
| `goal-loop-orchestra` | The looped orchestra, role graph, gates, and unanimity rule |
| `browser-cdp-proof` | Direct CDP harness: navigation, forms, screenshots, error budgets |
| `playwright-mcp-proof` | Browser proof through Playwright MCP tools |
| `ssh-db-corroboration` | Read-only DB checks that corroborate — never replace — UI proof |
| `test-data-discipline` | Prefix, cleanup, baseline, orphan handling |
| `evidence-chain` | Screenshots, manifests, SHA-256, signed reports |
| `defect-lifecycle` | FIX-nn: stage, backup, `php -l`/lint gate, deploy, rollback |
| `wave-campaign` | Briefs, wave execution, reproduction verdict vocabulary |
| `role-matrix-security` | Role ladder, direct-URL denial, CSRF, sessions, injection |
| `mobile-usability-hci` | Mobile viewport, HCI heuristics, accessibility, error surfaces |
| `forms-uploads-exports` | File uploads, validation, export byte-checks |
| `final-certification` | Six-signature certification protocol |
| `rule-enforcer` | Veto rules for safety, evidence, prefix, baseline, and deploys |
| `team-coordination` | Isolated lanes, evidence-first launch prompts, dead-session recovery |
| `ui-ux-craft` | Design a distinctive, accessible, secure interface with a uniqueness checklist |
| `claude-skill-optimizer` | Use Claude to review, optimize, and develop skills |

---

## 5b. Mission Control UI (new in 1.1.0)

A zero-dependency local dashboard that visualises the live campaign state — the **Certification Door** (a seal that opens only when every signature and proof gate passes), orchestra role graph, wave verdict heatmap, **Proof Wall** (browser-side SHA-256 re-verification of every evidence card against its manifest), security-proof panel, FIX timeline, and cleanup/baseline view.

```bash
PROOF_ROOT=/path/to/audit/proof-campaign node dashboard/server.js
# open http://127.0.0.1:8787
```

Fully documented (including the threat model and the security tests actually run) in `dashboard/README.md`. Loopback-only, CSP-locked, read-only, no CDN, optional env token gate. Self-test with `node dashboard/verify-dashboard.js`.

---

## 6. The goal loop (non-negotiable)

1. **Brief** → wave plan + test matrix + baseline.
2. **Reproduce** → each auditor independently records PASS / FAIL / BLOCKED / NOT TESTED with browser evidence.
3. **Adjudicate** → chief auditor rules defect vs probe artifact vs config-driven behavior.
4. **Fix** → FIX-nn, staged, backed up, lint-gated, rollback on failure.
5. **Re-verify** → the fix is proven independently by all four auditors, each with a fresh session.
6. **Cleanup** → all prefixed test data deleted via UI; baseline restored; orphan rows documented.
7. **Sweep** → full route sweep with zero error budget.
8. **Certify** → only when orchestrator + chief + four auditors are unanimous. Any silent failure reopens the loop.

---

## 7. Safety rails

- Live target only when explicitly authorized; no staging substituting for production proof.
- No real SMS/email/payments/payroll. No deletion or password change of real human accounts.
- Every created record carries the campaign prefix from `AUDIT_TEST_PREFIX`.
- DB is read-only for proof; write access only for documented orphan cleanup, tightly scoped and logged.
- Credentials live in env vars / credential manager / local login files — never in the repo, prompts, or logs.

---

## 8. Configuration

Copy `config/project.opencode.jsonc` into a project and `config/global.opencode.jsonc` into `~/.config/opencode/`. Set runtime environment variables:

```bash
AUDIT_BASE_URL=https://target.example
AUDIT_SSH_HOST=...          AUDIT_SSH_PORT=22       AUDIT_SSH_USER=...
AUDIT_SSH_KEY=/path/to/key  AUDIT_DB=...            AUDIT_DB_CNF=/path/to/my.cnf
AUDIT_LOGIN_FILE=/path/to/role2.json
AUDIT_TEST_PREFIX=ZZP-
AUDIT_CDP_A=9223 AUDIT_CDP_B=9224 AUDIT_CDP_C=9225 AUDIT_CDP_D=9226
# Optional orchestrator spot-check lane (not an auditor signature): AUDIT_CDP_LEAD=9222
```

See `config/env.example` for the complete template.

---

## 9. Updating with Claude

The `claude-skill-optimizer` skill drives a Claude reviewer lane through: read → critique → patch → verify → version bump. Run:

```text
Use the claude-skill-optimizer skill. Review skills/ and agents/ for V2 compliance,
prompt collisions, and missing evidence gates; patch in place; bump CHANGELOG.md.
```

---

## License

MIT — see `LICENSE`.
