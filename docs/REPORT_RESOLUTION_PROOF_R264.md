# Report resolution atomicity and review, local r264

24 November2026. Existing staff permissions retained. Report-card delete/show now captures exact report ID, target path, saved status/reason/preview, proposed content decision and account before an explicit review. Cancel sends nothing. Error blocks blind resubmit until new review. Resolved report actions disabled. Text distinguishes display deletion from permanent erasure and separates bans and rewards.

Handler no longer changes content first and best-effort closes an unchecked report afterward. It validates report exists/open/target matches and optional reviewed snapshot fields. The target status, any existing best-answer reversal, report resolution and new private audit are one commit, with target and report updateTime preconditions. Invalid states rejected rather than silently publishing. Existing no-report callers remain supported with status validation and audit.

Actual API emulator checks: mismatched/missing/resolved report, invalid state, stale reviewed reason, denied staff, forced commit failure, concurrent opposite decisions with exactly one winner/audit, and comment-specific resolution without parent deletion. UI emulator check: exact captured target/reason/preview, cancel no request, confirmed delete one request, saved status shown. Dark320px review screenshot inspected, readable and contained.971regular tests and lint/build pass.

No live owner/customer writes. No policies, rules, Firebase identity, Android, release notes or deployment changes. Pending automatic-filter review keeps its existing separate protected flow. Broader community lifecycle/race acceptance remains open; this is not full moderation acceptance.
