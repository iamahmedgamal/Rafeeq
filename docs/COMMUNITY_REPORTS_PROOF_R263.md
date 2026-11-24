# Community reports continuation, local r263

24 November2026. Community content reports previously stopped at latest80timestamp records. Now80-row document-ID ordered pages with lookahead include reports without a timestamp. Counts/order/live-not-snapshot scope stated explicitly. Provider identity overrides embedded ID, with exact reportID displayed. Legacy userReports remain separate, read-only30record mirrors and do not become actionable content reports.

Actual Auth/Firestore emulator UI proof:187fictional reports plus one existing fictional seed=188records. Half new records lack timestamp.80/160/188pages, denied next page retained160rows/cursor, retry reached188, terminal button disappeared, undated row reachable, no embedded ID displayed, full refresh reset80. Dark320px screenshot inspected. No real moderation action, awards or customer data mutation.

971tests/lint/build pass. Report query generations are invalidated on full refresh/unmount so old next-page responses cannot append to newly loaded rows. No rules/index/policies/roles/Android/release-notes/deploy changes. Moderation review and broader administration acceptance remain open; this proof closes report reachability, not every report lifecycle.
