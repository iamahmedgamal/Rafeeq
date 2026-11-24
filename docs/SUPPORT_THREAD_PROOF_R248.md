# Bounded support thread continuation

24 November 2026, local only.

Replaced the unbounded support-thread listener with a newest-50 live window and explicit older 50-row server pages. Timestamp/document identity ordering and overlap merge preserve chronological rows. Removed items from the live window are checked directly to distinguish eviction from actual deletion. Older loaded rows are not described as live. Error/retry keeps rows and cursor; explicit reset keeps the unsent draft. Undated reply exclusion is stated.

Actual dashboard/Auth/Firestore proof loaded 138 replies, denied an older page, retained the first 100, retried and exhausted the history. A new live reply merged to139 while retaining the oldest reply. Reset returned to50 without losing the draft. Two unit tests cover lookahead and merge ordering/identity. 951 regular tests and lint passed. Dark320 thread and retained draft were visually inspected. Final production/rules gate recorded in parent report. No real messages or notifications sent.
