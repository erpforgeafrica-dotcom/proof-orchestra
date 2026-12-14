---
name: Playwright MCP Proof
description: Use the Playwright MCP server for browser-first UI proof when direct CDP scripting is unavailable or when accessible/snapshotted interactions are preferred. Covers navigation, snapshots, screenshots, downloads, and console capture.
---

# Playwright MCP Proof

## Setup

```bash
opencode mcp add playwright --global --url https://mcp.playwright.dev/mcp
opencode mcp list
```

If sign-in is required, use `/mcps` and authenticate interactively. Never inline a token.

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
