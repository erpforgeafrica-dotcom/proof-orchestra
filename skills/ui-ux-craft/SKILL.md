---
name: UI UX Craft
description: Design a distinctive, accessible, secure interface — visual identity, information architecture, interaction states, mobile behaviour, and a uniqueness checklist. Use when building or redesigning any user-facing UI, dashboard, or tool surface.
---

# UI/UX Craft

## 1. Identity before pixels

Write one sentence: *"This is the only <category> that <unique promise>."* If the sentence could describe a dozen competitors, keep designing. Derive a **signature element** — one visual motif users will remember (a seal, a lattice, a timeline ribbon, a constellation). Repeat it in the logo, empty state, loading state, and success state.

## 2. Information architecture

- One primary action per screen. Everything else is secondary or tucked away.
- Group by user goal, not by code structure. Label groups with verbs ("Verify", "Prove", "Certify"), not nouns ("Data", "Config").
- Progressive disclosure: overview → detail → evidence. Never show raw internals on the first screen.

## 3. Interaction states (design all five)

| State | Requirement |
|---|---|
| Empty | Explain what will appear and how to populate it; never a blank box |
| Loading | Skeleton or status line with what is happening; no infinite spinner |
| Success | Show the result and the next action; never a toast that disappears without trace |
| Error | Name the field/cause and the fix; keep user input intact |
| Partial | Show what succeeded, what failed, and what to retry |

## 4. HCI heuristics (apply explicitly)

- **Visibility of system status** — the user always knows what the system is doing and why.
- **Match system ↔ real world** — vocabulary from the user's domain (verdicts, seals, signatures), not implementation jargon.
- **User control and freedom** — undo/cancel, clear exit from every state, no irreversible action without confirmation.
- **Consistency and standards** — one icon = one meaning; one colour = one semantic across the whole product.
- **Error prevention** — disable impossible actions, validate early, confirm destructive operations.
- **Recognition over recall** — show options; don't make users remember commands.
- **Flexibility** — keyboard shortcuts for power users, visible controls for everyone.
- **Aesthetic minimalism** — remove anything that does not help the current goal.

## 5. Accessibility (non-negotiable)

- Semantic markup: `header`, `nav`, `main`, `section`, `button`, `table`/`dl` for data.
- Every interactive element: focusable, visible focus ring, accessible name, correct `aria-*` state.
- Contrast ≥ 4.5:1 for text (≥ 3:1 for large text/borders). Never colour alone for meaning — pair with text/icon.
- Respect `prefers-reduced-motion`; provide `prefers-color-scheme` where practical.
- Mobile 390×844: scrollWidth == clientWidth; touch targets ≥ 44px; primary actions visible without horizontal scroll.

## 6. Security by design

- Local-only tools bind to `127.0.0.1`, never `0.0.0.0`.
- Path inputs are resolved and prefix-checked; reject `..` and absolute escapes.
- Render untrusted text with `textContent`, never `innerHTML`; no `eval`, no remote scripts/fonts/CDNs.
- Set a strict `Content-Security-Policy`; serve only static assets from `self`.
- Read-only surfaces expose GET only; never add write endpoints to a proof viewer.
- Secrets never reach the browser: no tokens, cookies, login files, DB credentials in any payload.
- Optional auth gate via env token for non-loopback deployments; document the threat model.

## 7. Feature optimization

- Zero build step and zero runtime dependencies where possible.
- One HTML file + one CSS + one JS is a feature, not technical debt, for a local tool.
- Cache nothing that can go stale without a visible "refreshed at" timestamp.
- Poll with a visible interval and a pause button; never busy-wait.
- Keep payloads small: send summaries, fetch evidence on demand.

## 8. Uniqueness checklist (run before shipping)

- [ ] One signature element appears in ≥ 3 states.
- [ ] The product name/passphrase appears in the interface, not just the repo.
- [ ] At least one interaction exists nowhere in competing tools (e.g. a unanimity seal, an evidence lattice).
- [ ] Empty and error states are written, not default.
- [ ] Mobile viewport verified with scrollWidth == clientWidth.
- [ ] Keyboard-only flow completed end to end.
- [ ] CSP set, no external requests, path guard tested with `../` and encoded traversal.
- [ ] A security-proof note documents the threat model and what was tested.
