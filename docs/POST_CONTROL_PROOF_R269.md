# Post pin/comment control review, local r269

24 November2026. Direct pin/unpin and lock/unlock now capture exact post identity/title/current flags/status/account before review. Cancel sends nothing. Confirm sends only the intended flag and captured comparison; no content/status/points changes. API rejects absent post/no supplied flags/stale review, uses target revision and create-only private audit in one commit instead of unguarded patch.

Actual UI fictional hidden p1 pin review/cancel/no-send, then lock review/exact one-request successful save. Dark320px screenshot inspected. Actual API missing/no-op/stale, forced commit failure, concurrent opposite locks one winner/audit and unchanged body/status pass.971tests/lint/emulatorbuild pass. No live control action, policy/rules/index/roles/Android/name/release-note changes. Production10bafe6, local only, no tiny publish. Remaining universal authoring/controls acceptance stays open.

r271 correction: parent pixel review caught the 320px confirm label clipped by the horizontal action row. Shared ConfirmModal now stacks actions below380px and wraps padded labels. Exact current rebuild, repeated r269/r270 UI cancel-save proofs and973 tests passed. New320px screenshot inspected: both full action labels visible. This supersedes the earlier mobile action-row acceptance.
