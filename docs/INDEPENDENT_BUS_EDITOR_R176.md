# Independent cloud bus route editing, r176

Local implementation only, not shipped. The existing transport records panel now edits route text and notes for existing independent cloud bus records. Bound corrections to a bundled bus identity remain on their separate reviewed import route. Train and metro shapes are not silently treated as buses.

Identity, original source/date, fares, coordinates and unknown fields remain unchanged. Any text edit clears prior fare/schedule verification and marks current operation unconfirmed. The actual customer bus card shows the new manual/unconfirmed source and reading date separately rather than presenting the original source date as proof of the changed route.

Review/cancel, dirty-refresh cancellation, atomic before/after audit, whole-snapshot conflict rejection, retained draft, cache invalidation and customer readback use the existing bounded transport editor. Source HTTPS/date and text shape/length checks remain required.

Validation: 903 regular tests, lint and production web build passed. Actual built dashboard → real local Firestore → actual customer bus component tested review/cancel/save/readback, custom fields, verification flag removal, concurrent race and audit. Inspected 390 px light review, 320 px dark conflict, and final updated customer card pixels. Full rules suite last passed90 tests at r175; no rules changed here.

No production reads, new data research, live roles, spend, CI, publication or policy changes.
