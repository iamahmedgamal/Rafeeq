# Administrative audit history paging, r196

Administrative audit view previously stopped at50records. It now reads explicit50-record pages plus one-row lookahead, stable timestamp-field/identity cursor, guarded load, refresh reset, retained rows/cursor on failure and retry. Older results remain visible during loading or failure. No live listener added.

Important existing source limit is now explicit: old ISO strings and Firestore timestamps sort as different field types, so this is not a unified chronological merge. Records without ts are not in ordered results. Pages are not a database-wide snapshot. Existing restricted audit readers are unchanged.

Actual built dashboard/local Firestore with107fictional same-timestamp audits:50→100, denied append retains100, permission restoration/retry→107, no false continuation, explicit refresh resets50.390light oldest records and320dark history pixels inspected, readable/no horizontal overflow.929regular/lint/production build pass;96rules result retained, no rule changes. No production dashboard, document request, sweep, external probe, CI, APK or publication.
