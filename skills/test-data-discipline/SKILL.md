---
name: Test-Data Discipline
description: Create, track, and remove test records safely — unique prefix, UI deletion, baseline restoration, and documented handling of orphaned rows that have no UI path. Use for every campaign that writes to a live system.
---

# Test-Data Discipline

## Prefix

Every created record uses `AUDIT_TEST_PREFIX` (default `ZZP-`), ideally with an auditor tag: `ZZP-SOLO-F6-EMP`, `ZZP-GOLDIE-F4-PAGE`. This makes residue scans unambiguous and prevents collisions between parallel lanes.

## Lifecycle

1. Record baseline counts for core tables before the first write.
2. Create through the UI with the prefix.
3. Track each created id in a case log.
4. Delete through the UI in the same lane that created it; fresh-reload verify absence.
5. Re-check baseline and run the full prefix scan.

## Orphans (the hard part)

Deleting a parent through the UI may leave child rows behind. This is itself a finding:

- Bank rows left when an employee is deleted → cascade defect → fix + verify.
- Parent/guardian rows left when a student is deleted → UI-delete the parent (which cascades credentials).
- History/log tables with no standalone UI → DB cleanup exception.

For any orphan cleanup via DB:

- Scope with `prefix LIKE` **and** `parent_id NOT IN (SELECT id FROM parent)`.
- Log the exact SQL, row ids, and justification in `cleanup-report.md`.
- State clearly: this is cleanup, not UI proof, and the underlying cascade defect was fixed separately.

## Baseline

The baseline is the pre-campaign state of core tables (students, classes, roles, staff, parents, sessions, books, pages, marks). Record it in `evidence/baseline-counts.txt`. A campaign is not complete until counts return to baseline and prefix residue is zero.

## Never

- Delete or modify records belonging to real people.
- Reuse a real account for a test write.
- Leave a "disposable" record because the cleanup probe failed.
