# Existing transit hub editing, r174

Local implementation only, not shipped. Existing hub records can now edit their destination/route lines and note through the existing transport records panel. Identity, city, coordinates, fares, original source, unknown fields, and original routes-versus-lines array shape are preserved. Train, metro, and bus schemas are not silently treated as hubs.

The editor requires a source HTTPS URL and a nonfuture reading date, rejects malformed fields, blank routes, duplicate routes, unsupported shapes, and silent clearing of an existing note. Captured review and cancellation retain the draft. A full-snapshot transaction rejects concurrent changes and writes before/after audit with the record. Any edit clears prior fare/schedule verification, and the actual customer hub card labels the edit as manual/unconfirmed with its separate source and date.

Evidence:
- 900 regular tests, lint, and production web build passed.
- Actual built full dashboard, real local Firestore, and actual customer transport component exercised edit, review/cancel, dirty refresh cancellation, transaction/save/readback, preserved custom fields, fare-verification removal, audit, concurrent conflict, and retained draft.
- Inspected review at390px, conflict at320px dark, and customer hub card at320px. Source/date label remains readable.
- Reran the full actual intercity editor/customer path after sharing the records panel. It passed, including atomic before/after audit and conflict handling.
- First hub harness used the wrong customer tab label. Corrected its selector to the actual stops tab and reran successfully.

No live quota reads, policy decisions, costs, roles, CI, or publication were changed. Broad directory expansion and universal transit authoring are still not claimed.
