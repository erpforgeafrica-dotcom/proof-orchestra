---
name: Forms Uploads Exports
description: Use when verifying forms, uploads, and exports end to end — validation, image-vs-document rules, edit previews, delete cleanup, filtered-content export checks, and SHA-256 byte checks. Use for CRUD and data-integrity cases.
---

# Forms, Uploads & Exports

## Forms

- Fill every required field using real UI controls; select dropdown values by visible text, not index guessing.
- Submit, observe validation, then **fresh re-navigate** to confirm persistence.
- Edit an existing record and confirm the change persisted (name, dates, selections).
- A success toast with no persisted change is a FAIL.

## Uploads

Classic defect: image inputs validated against document-extension rules (or vice versa), causing `fileupload()` to return null silently. Test:

1. Valid image on an image field → saved; detail view shows a thumbnail.
2. Invalid extension / oversized file → visible per-field error; rejection recorded in logs.
3. Edit form → existing file preview shown, not forced re-upload.
4. Delete → uploaded file and thumbnail removed from storage (read-only filesystem check).
5. Copy/duplicate → file copied rather than referenced.

Use `setFile(cdp, 'input[name="photo"]', fixture)` and byte-check the resulting storage path when accessible.

## Exports

Click each visible export control (CSV / Excel / PDF / Copy), capture the download, and assert:

- Nonzero bytes.
- Magic bytes: `%PDF` → PDF, `PK` → XLSX, plain text → CSV.
- SHA-256 recorded in evidence.
- Content matches the filtered list (not header-only when rows exist).

Icon-only buttons may be missed by text matching — locate them by class or action attribute as well. If an export produces a header-only file over a populated dataset, that is a FAIL.

## Deletes with constraints

A delete refused by a foreign-key guard may still show a success toast. Verify by fresh reload that the row remains. The correct behavior is a visible refusal message; a misleading toast is a defect.
