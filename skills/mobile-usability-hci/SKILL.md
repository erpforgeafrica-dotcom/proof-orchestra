---
name: Mobile Usability HCI
description: Run HCI and usability evaluation of the live UI — mobile viewport overflow, visual hierarchy, error clarity, affordances, accessibility snapshots, and task-flow friction. Use for the auditor-nova lane and any mobile/usability case.
---

# Mobile Usability & HCI

## Viewport proof

Set device metrics to 390×844 (DPR 2, mobile) and screenshot: dashboard, primary list, detail/form, and report/export page. Check:

```js
({ scrollW: document.documentElement.scrollWidth,
   clientW: document.documentElement.clientWidth,
   overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth })
```

`overflow === false` is required. A table that scrolls internally is acceptable if the horizontal scrollbar is discoverable and primary actions stay visible — record it as a minor note, not a FAIL.

## HCI heuristics applied to live screens

- **Visibility of system status:** is the result of an action immediately clear? A "Deleted" toast over a row that still exists is a misleading-status defect.
- **Match between system and real world:** labels, dates, and role names should match user vocabulary.
- **User control and freedom:** cancel/back on destructive confirmations; no accidental irreversible action.
- **Consistency and standards:** same icon/control means the same action across modules.
- **Error prevention + recovery:** validation messages name the field and the fix; never a blank row or silent no-op.
- **Accessibility:** use Playwright's accessibility snapshot; check focus order, labels, contrast, and reachable controls at mobile width.

## Deliverable

Per screen: screenshot, overflow metrics, 3–5 heuristic observations with severity, and any task-flow blockers. Distinguish **usability observation** (subjective, advisory) from **functional defect** (objective, must fix). Only functional defects enter the FIX loop; observations go in the final report's notes.
