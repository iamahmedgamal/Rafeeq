# Exact studio head read

24 November 2026. Local only.

Found a data-loss path in both studios: when the current version was outside the first 15 history rows, the editor fell back to the public head. Public heads intentionally omit unpublished cards and disabled assets. A later save could silently drop those private drafts.

The editor now uses its exact current archive, reading that version directly when absent from the history page. Missing, denied or malformed archives lock saving instead of allowing a public-only overwrite. Unversioned legacy heads and absent new studios remain supported.

Actual dashboard/Auth/Firestore/account proof seeded 36 newer history rows ahead of the current archive, with a private card and a disabled Pro background. Both appeared despite only 15 history entries loaded. Actual save/readback retained all private entries. Removing the new archive and refreshing locked save. Three unit tests cover loaded/current archive resolution, legacy/absent heads and error boundaries. 946 regular tests, lint and production build passed. Rules unchanged since the 98-test passing r242 run. Inspected 320px dark screenshots show retained drafts and disabled controls without horizontal overflow.

No deployment, live owner data, release-note text, Android or policy writes.
