---
name: Role Matrix Security
description: Test authorization boundaries — role ladders, direct-URL denial, stale CSRF tokens, session/logout behaviour, injection-shaped input, and clean error surfaces. Use for security-oriented and cross-cutting audit cases.
---

# Role Matrix Security

## Role ladder

Map each role to routes: superadmin, admin, teacher, staff, student, parent, public. For each restricted route, test:

1. **Sidebar visibility** — is the menu item hidden for the lower role?
2. **Direct URL as lower role** — does it redirect cleanly with an access-denied message, no partial data, no 500?
3. **POST authorization** — a tampered/forged request must be 403 even if a GET form renders. If a restricted edit form renders, that is a defect even if POST is gated; fix the GET gate.

## CSRF & session

- Tamper the token on a disposable form POST → expect HTTP 403, no record created.
- Omit the token → expect 403.
- Logout → direct URL to a protected route → redirect to login; browser Back must not reveal cached protected content.
- Idle expiry: if not tested, say NOT TESTED.

## Injection-shaped input

- `' OR 1=1 --`, long strings (2000–5000 chars), XSS-shaped payloads in search and form fields.
- Expect empty state or literal echo — never a 500, SQL dump, or alert.

## 404 & error surface

- Unknown route → custom 404, not a stack trace.
- Forced AJAX 404 → error shown, no forever-"Processing" overlay, submit button re-enabled.
- Empty required field → inline validation message, no blank row inserted.

## Common real defect

A controller gates `permission()` but not `edit()`: the lower role can see a prefilled privileged form. Fix by adding the same superadmin/permission gate to the GET action, then re-verify as the lower role on an independent lane.
