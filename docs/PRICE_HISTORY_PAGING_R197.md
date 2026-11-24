# Price history beyond thirty, r197

Price change history now has explicit30-record pages plus lookahead, stable timestamp/identity cursor, duplicate guard, retained failed-append rows/cursor, retry and independent refresh. Reading history does not reset the current price/source draft or reload service data. Existing reviewed save/atomic audit path unchanged. UI states loaded count, missing-timestamp exclusion and non-snapshot pages.

Actual built dashboard/local Firestore with67independent fictional price logs:30→60→denied retains60→retry67→no false more→refresh30.390light oldest record and320dark history pixels inspected, readable/no horizontal overflow.930regular/lint/production build pass;96rules result retained, no rule changes. No live reads/writes, actual fee/source changes, external requests, CI, APK or publication. Historical data itself remains source-dependent, not verified by paging.
