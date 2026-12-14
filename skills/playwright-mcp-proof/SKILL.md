---
name: Playwright MCP Proof
description: Use when browser proof should come from Playwright MCP instead of CDP — accessible snapshots, role-based interactions, screenshots, downloads, and console capture for HCI-oriented cases. Keep CDP for bulk sweeps.
---

# Playwright MCP Proof

## Setup

```bash
# Single-operator use: official local server (stdio). Node 20+ required.
opencode mcp add playwright --global -- npx -y @playwright/mcp@latest
opencode mcp list
```

For parallel auditor lanes, do **not** share one server or browser context. Start one server per lane with its own profile and port, then register each by name (`playwright-goldie`, `playwright-nova`):

```bash
npx -y @playwright/mcp@latest --port 8931 --user-data-dir /path/to/goldie-profile
opencode mcp add playwright-goldie --url http://127.0.0.1:8931/mcp
```

Use a different port and profile directory per lane. The `/mcp` path is the HTTP endpoint documented by Playwright MCP. If a remote server requires sign-in, use `/mcps` and authenticate interactively. Never inline a token.

## Tool usage (names follow the connected server; discover with `search` in Code Mode)

- `browser_navigate` → open the live route.
- `browser_snapshot` → accessible tree; use it to locate controls by role/name rather than fragile CSS.
- `browser_click`, `browser_type`, `browser_select_option`, `browser_press_key` → real UI interactions.
- `browser_take_screenshot` → evidence artifact.
- `browser_console_messages` / `browser_network_requests` → error budget.
- `browser_wait_for` → settle DataTables / SPA loading.

## Proof rules

1. One isolated browser context per auditor; no shared session.
2. Every interaction that changes state gets a before/after screenshot plus a fresh reload verification.
3. Downloads: capture the file, check magic bytes and size, record SHA-256. A zero-byte or header-only export over a populated list is a FAIL.
4. Failures are reported as PASS / FAIL / BLOCKED / NOT TESTED with the snapshot that proves it.

CDP scripting remains the preferred lane for bulk sweeps; Playwright MCP is preferred for accessibility-oriented (HCI) cases and when a visual snapshot is the evidence.
