# Support state review and atomic audit, r191

Local implementation only. Close/reopen and escalation changes now capture ticket identity, expected field and next value into a review. Cancel retains unsent reply; same-field concurrent state change refuses save. State update and audit create are one transaction, preserving unrelated fields and the reply draft. Loaded paginated older ticket state updates immediately after confirmed success. No new roles or audit-read access.

Actual built dashboard/local Firestore: close review/cancel with draft retained, confirmed close source readback, reopen, escalate/unescalate, forced concurrent state change blocks stale close, conflict cancellation retains draft.390light and320dark pixels inspected, no overflow.924 regular tests,96 rules tests, lint and production build pass. Rules test confirms tickets-only staff may perform the atomic change but may not read auditLog; denied audit creation rolls state back. Initial test attempted that forbidden audit read, corrected the test rather than widening access.

No real-customer action, source/rule policy change, live reads/writes, CI, push, APK or publication. No claim every support state race is covered.
