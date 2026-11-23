# Bundled and remote service authoring, r112

Private continuation of r111. No release, live rule change, production write or new role.

The actual Services editor previously offered only cloud records. A bundled service without an override could only be selected after bulk seeding. The list now merges every bundled identity with all remote-added identities, labels which records exist remotely, and lets an authorized editor select a bundled service directly. Its form uses the effective bundled content, but its transaction still expects the raw absent remote document. Review cancel creates nothing. Confirm creates only the selected override and audit record. A concurrently created override conflicts instead of being overwritten. Remote removal remains available only for existing cloud records, and removing a bundled override returns its base row to the list.

Search supports name or stable ID, Arabic diacritic/alef normalization and Latin case folding. A filter separates all, remote and bundled-only rows. Shown/total/cloud counts are independent of search. No-match state has recovery guidance and does not pretend the catalog is empty. Search/filter changes do not clear a service draft. Existing dirty/save/source guards remain.

## Proof

- 776 regular tests, 84 rules/actual-handler tests, lint, production build and emulator build pass.
- Fresh isolated component proof selects a bundled id-card with no cloud document, opens actual before/after review, cancels and verifies no write, then confirms and verifies effective documents plus unconfirmed manual entry. It also verifies searchable exact identity, empty search, existing unknown metadata preservation, stale save, target-specific delete cancellation/confirm and restored base row. Prior r111 source-denial and short-review proof reruns in the same script.
- Separate fresh isolated integrated dashboard save to actual customer service screen passes, including retained legacy checklist identity. Fixture scripts are not run in the same Auth session.
- Inspected actual390 no-match and320 dark restored-base-list pixels. No horizontal overflow; labels/counts and target actions wrap and remain usable. Customer floating button overlap recorded in r111 remains open, not reclassified as fixed.

`serviceEditorCatalog` keeps raw remote absence distinct from effective display data; tests protect that distinction. No API, rules, identity, entitlement or paid service changes. History/restore is separate and not connected. Full B1/B2, source and physical-device gaps remain. Fixed21 score stays59.52%, exactly B4 accepted earlier. Published305 remains unchanged.
