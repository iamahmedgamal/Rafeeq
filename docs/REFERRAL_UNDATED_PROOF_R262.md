# Referral undated continuation, local r262

24 November2026. Keeps the existing dated/newest mode and adds explicit all-records document-ID scope. Scope switch resets rows and cursor; controls are disabled and guarded during an in-flight query. The current scope states whether missing timestamps are excluded. All-records scope includes them, but makes no timeline claim. Daily chart omits undated records rather than assigning a date.

Actual UI/Auth/Firestore emulator proof:1047fictional registered records with523missing timestamps. All-records mode100through1047, failed-page preservation/retry, terminal state and refresh passed. Switching back to dated mode resets and terminates at524, without duplicate mixed-scope records. Totals use saved historical15+5bonuses:1047records show20940points, not current settings. Dark320px screen inspected, readable selector, scope description and counts. A unit test separately checks undated rows count but do not enter dated chart buckets.

971regular tests and lint pass. Existing award review and policy unchanged. No owner writes, real rewards, rules, deployment, Android, or release-note changes. Broader reward enforcement acceptance remains open.
