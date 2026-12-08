# Referral ledger continuation

24 November 2026. Local only, not deployed.

Replaced the fixed newest-1000 referral sample with explicit 100-row server pages, timestamp plus document-ID ordering, lookahead and deduplicating merge. Metrics and chart copy now describe all loaded rows, not a fixed 1000 or the whole database. Undated exclusion and non-snapshot paging are stated. Append failure preserves rows/cursor and supports retry; fresh refresh invalidates old metrics and starts from the first page. Removed unrelated global Firestore network toggling from refresh.

Actual dashboard and Firestore emulator proof loaded 1047 same-timestamp rows, crossing the previous 1000 cap. Denied third page retained the first 200, retry completed all pages, load-more disappeared and reset returned to 100. The dark 320px view showed 1047 successful referrals and 20940 recorded points with no horizontal overflow. Unit tests cover lookahead, canonical IDs and overlap merge. 948 regular tests, lint and production build passed before the final unmount/StrictMode epoch cleanup adjustment; final gate reruns them. No referral awards, owner data, live configuration or release-note text changed.
