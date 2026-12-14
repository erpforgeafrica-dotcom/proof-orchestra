---
name: Browser CDP Proof
description: Use when browser proof must be collected through the bundled dependency-free CDP harness — navigation, real UI actions, screenshots, network/error capture, fresh re-verification, and zero-error route sweeps. Prefer Playwright MCP for accessibility-oriented cases.
---

# Browser CDP Proof

Use the bundled `harness/cdp.js` (Node ≥ 22, no dependencies) or an equivalent CDP client. The four auditors own ports `AUDIT_CDP_A/B/C/D`. `AUDIT_CDP_LEAD` is reserved for orchestrator spot-checks and is never an auditor signature. Use a dedicated Chrome profile per lane so sessions and cookies never collide.

## Core API

```js
const { attach, evalIn, navigate, shot, setFile, sleep } = require('./cdp');
const { cdp } = await attach();          // reads CDP_PORT env
await navigate(cdp, base + '/student/view', 1200);
const exists = await evalIn(cdp, `document.body.innerText.includes('ZZP-')`);
await shot(cdp, 'evidence/W2-01.png');
await setFile(cdp, 'input[name="photo"]', fixture);
cdp.close();
```

## Case recipe

1. `navigate` to the canonical route, wait for `readyState === complete`.
2. Capture a **before** screenshot.
3. Act through the real UI: click buttons, fill form fields, select dropdown options, trigger `confirm_modal()` and click `.swal2-confirm`.
4. Capture **after** screenshot and a DOM/network snapshot.
5. **Fresh re-navigate** and re-check. DataTables and SPA skeletons make immediate post-submit checks unreliable.
6. Record PASS / FAIL / BLOCKED / NOT TESTED with evidence paths.

## Common pitfalls (all encountered in production)

- **Stale login:** a long audit expires the session. Re-login via the local login file before assuming a page is broken.
- **Stale DataTables row:** after a delete the row stays in the DOM; reload before clicking the next row or you will re-delete the same id.
- **Wrong selector:** `btn_delete()` renders `<button onclick=confirm_modal('URL')>`, not an anchor with `href`. Extract the URL from the `onclick` attribute.
- **Backtick/template escaping:** when injecting a URL into page JS, use `JSON.stringify(url)`, not hand-built template strings.
- **Injection-shaped search:** type `' OR 1=1 --` into DataTables search; expect an empty state, never a 500 or dump.
- **Error budget:** every navigated route must have zero JS exceptions, zero console errors, zero bad (4xx/5xx) requests, except deliberately probed ones which are recorded as evidence.

## Sweep

`harness/sweep.js` walks a route inventory (from `MENU-INVENTORY.md` or discovered links), records controls/forms/tables counts, and flags any bad request, exception, or console error. Target: zero flags. A single flagged route is a finding until explained.

## UI action helpers

- Confirm dialogs: `confirm_modal(url)` → wait → `document.querySelector('.swal2-confirm').click()`.
- Form submit: find the form by `action` substring, click the visible Save/Submit button.
- Rich text (Summernote): set via `jQuery(el).summernote('code', html)`.
- Download/export: hook `URL.createObjectURL` or use Playwright's download event, then byte-check the file (`%PDF`, `PK`, CSV text) and record SHA-256.
