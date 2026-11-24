# Automation run history pagination, r183

Local implementation only. The automation run history now reads25 dated records per explicit page with26-record lookahead, deterministic executedAt plus document-identity order, document cursor and identity de-duplication. Failed append keeps the previous rows and cursor for retry; refresh resets to the first page. The screen says this is a current paged read, not a stable whole-history snapshot, and excludes undated legacy records explicitly. It does not enable any of the four unimplemented jobs.

Actual built dashboard with real local Firestore used57 synthetic same-timestamp records. Pages25→50→57 passed, denied append preserved50, retry reached57 with no false next-page control, and refresh reset25. Inspected390light and320dark pixels.909 regular tests, lint and production web build pass. No rules, live data, quota reads, scheduled jobs, CI, push or publication changed.
