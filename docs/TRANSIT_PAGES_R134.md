# Transit moderation inventories r134

Private B1 continuation. Fixed21 stays64.29; no whole B1 promotion or publication/deployment. Existing route review/reward logic retained.

Proposals and reports now have independent server cursor paging,50+1/40+1 lookahead, loaded-only normalized search, loading/error/empty/retry. Stable document-ID order includes legacy rows without createdAt/ts, explicitly not newest-first. Duplicate rows skipped on append, stale/unmounted results ignored, overlapping reads locked. Refresh resets that source from the first page. Failure keeps old rows visibly qualified and blocks route decisions until successful retry. No new composite index or rules.

812 regular tests,85 rules/workflow tests, lint/build pass. Actual built full Transport dashboard with53 undated proposals plus existing seeded route and43 undated reports:50/40 initial pages,54/43 after continuation, search route52/report42, exact route52 review/cancel, source denial disables stale route actions, restored rules/retry and second page recover.390 exact review/report and320 dark recovered proposal pixels inspected, readable with no horizontal overflow. This covers these moderation inventories, not every B1 section or production dataset. Concurrent inserts/deletes across separate pages are not a snapshot guarantee; refresh re-reads from start.

Release prerequisites remain bound transit server/admin coordination; schoolFlow/schoolGuide/placeDetails/intercity server compatibility; catalogImports(kind ASC,at DESC) index; corrected inherited notes and final matched binary. Native306 predates r126-r134.
