# Bounded staff directory

24 November2026,18:42 Cairo. Local only.

Replaced the unbounded full staff-directory read with explicit50-account server pages, document-ID/email ordering and one lookahead. Continuation deduplicates by authoritative document ID, not an embedded legacy email field. Failed continuation preserves rows/cursor for retry. Refresh resets to the first page; successful staff mutation invalidates the directory. Exact-account read and reviewed atomic CRUD stay unchanged.

Actual current dashboard proof:139accounts, first50→100; deny next query, retain100; restore rules/retry to139; no duplicate identities or false continuation; reset to50. Fixture embedded a different email field to prove real document identity wins. Dark320px directory inspected, no horizontal overflow.

Existing actual staff CRUD regression separately passed create/preset/review/cancel/save/concurrent edit/self-protection/delete. It requires a fresh Auth emulator because its original seed script is not idempotent; a combined same-emulator attempt failed at duplicate signup, not a product regression. Ran cleanly on its own afterward. No live roles/rules changed.

960regular tests, lint and emulator build pass.98rules unchanged from r251. Every role/permission combination is not covered by this paging proof.
