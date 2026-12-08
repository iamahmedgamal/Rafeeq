# Requested local extensions, 22 November 2026

These additions are tracked separately from the accepted 21-row baseline and do not change its score.

## Authority and release limits

At 13:33 Cairo the owner approved a local, own-ticket read receipt fix in response to the narrow permission question at 13:30. The new branch permits an authenticated ticket owner to change only unreadUser from true to false, including answered and closed tickets. It does not reopen, add messages, alter other fields, expand staff roles or grant access to another owner. Publication was expressly excluded.

The receipt change was scoped to the owner's 13:33 Cairo instruction and does not grant broader ticket-edit permissions.

All remaining work is local implementation and synthetic testing. No production moderation, live profile/reply changes, publication, deployment or new production reads are authorized by these feature requests.

## Sent reply editing

The owner's 13:37 clarification limits the requested editor to sent support replies, not a new direct-message editor. Customers should not see a support edited badge. Community posts, comments and nested replies should show their edited state for transparency.

Existing community server actions write editedAt and the public CommunityTime component renders it on posts, comments and nested replies. Actual end-to-end verification remains required.

The support thread rule currently permits reads and creates, not edits. Do not add another client rule exception under the receipt approval. A ticket-permission-checked action in the existing community endpoint can handle a support edit without adding an API function. Preserve ticket status, unread state and original timestamps. Use atomic edit plus private audit history, retain original and replacement text, and reject stale concurrent edits. Do not expose audit history to customers. Authorship of legacy replies without a recorded sender remains unresolved; do not attribute them to the current staff account.

## Username exceptions

Ordinary normalization currently truncates to 20 ASCII characters. Existing staff profile editing already bypasses the ordinary minimum, but shares that truncation. A longer staff-assigned name needs its own bounded validation path, no silent truncation, stable uniqueness and conflict checks, and preservation when the owner saves unrelated profile fields. No role grant is requested.

The implemented local preparation cap is64 ASCII characters, bounded for identity input and mobile labels rather than attributed to a provider limit. The cap and reason were reported before any release promise. Mentions, reply metadata, onboarding and leaderboard validation now preserve the exact assigned name, with mobile wrapping. Actual1/64-character and owner-preservation tests pass. No live assignment or release is authorized. Preserve reserved-name assignment exceptions for authorized staff without making those names claimable by ordinary users.

## Reserved names and abuse review

Expand protected official/staff/support names and distinguished names. Keep exact matching, normalization, uniqueness and existing role checks explicit. Do not silently reserve every ordinary personal name.

The owner requested broader Arabic, Egyptian, Franco-Arabic and English abuse handling in posts/comments, with removal or review, warnings and repeat escalation. Use review-first preparation pending a defined sanction policy. Ambiguous or quoted words must not automatically delete content, raise strikes or ban an account. Thresholds, warning wording, appeal/override behavior and escalation policy remain unresolved. No automatic penalties are ready or authorized for production.


## r33, November 22, 2026, 14:22 Cairo, local only

Community post and comment editing is now tested through the dashboard and a fresh customer reload. Both public edited timestamps remain visible. Non-deleted comments have an editor; deleted history is read-only. Community edits use an atomic private audit, current-version preconditions and original-text checks. Only a boolean and editedAt go into public edit metadata, not a staff email. Post editors retain their initial expected text rather than adopting a later refresh silently.

New suspected post/comment submissions go to review-first holding. Full text and matched candidate are saved privately in communityModerationLogs, with a held content document. The client shows a neutral, visible notice and does not insert the held candidate into the public feed. A filter match is not a confirmed violation. No automatic points, notifications, counter changes, strikes, mute or ban occur on hold. Ordinary and limited staff cannot decide a review. An authorized explicit decision atomically publishes or declines publication with a private audit. Publication increments applicable counts once, without points. Duplicate decisions, concurrent decisions, hidden/missing parents, stale text, failed commits and failed audits are protected. The older status-only moderation action cannot bypass a pending filtered review.

Pending review retrieval is independent of the recent 40-item history. A 50-item pending cursor supports additional pages. Actual UI proof used 101 old pending fixtures plus newer resolved history: the last pending fixture was absent initially and reachable exactly once after two more pages. All screenshots were inspected at 390px width. The post/comment markers, neutral warning, editor, queue and final page are readable. A clipped fixed notice was corrected to a visible sticky status message. Comment entry remains usable without a squeezed send button.

26 additive review variants and zero-width handling were added. Baseline terms remain intact. Configured whitelist exceptions remain effective. Phrase-prefix matching no longer mistakes an ordinary longer word for a shorter multiword candidate.

Validation: 502 regular tests pass, lint and emulator build clean, 15 actual-handler negative/race/atomicity checks pass, and all 52 emulator/rules tests pass. All data and accounts used are synthetic and local. No rule/role changes, added API functions, production reads, live assignments, push, deploy or publication.

Limits: this queue covers NEW post/comment submissions, not retrospective scanning. Flagged own-post edits retain their existing rejection behavior and do not enter this queue. Automatic warning/strike/ban thresholds, appeals and policy remain undecided and unimplemented. This is an extension outside the frozen 21-row denominator. Accepted score remains 11/21 = 52.38%, 4 done, 14 partial, 3 not done.


## r34, November 22, 2026, 14:57 Cairo, local only

The r33 own-post-edit rejection gap is resolved locally. Flagged edits to an active post now stage a private proposal, retaining the published original unchanged. The original snapshot, candidate and exact original document version are retained in the review record. The customer sees a neutral notice. Existing Pro/owner/staff editing limits are unchanged. Deleted or hidden history cannot be edited. Oversize input is rejected rather than silently cut. Identical pending retries are read-only; later replacements retain the previous proposal in a private immutable audit and have a four-second submission limit.

Staff review shows the original snapshot and candidate together. Rejection closes only the request, leaving the public original untouched. Approval applies the candidate with the public edited timestamp and a private audit, without points, counts, notifications or sanctions. Approval is deliberately conservative: any change to the original document version, including unrelated activity, requires a fresh request. A later clean own edit supersedes that author's pending proposal atomically. Direct edits and approvals have preconditions and atomic private audits. Closing a stale, deleted or missing target request never restores, hides or recreates current content. The same stale-request closure fix applies to r33 new-submission reviews.

Actual customer/staff UI proof covers private staging, unchanged original after reload, rejection, approval, fresh customer reload with edited marker, network failure with explicit retry, and preserving unsent text on a stale conflict. Separate customer/staff sessions were used for the complete flow. Screens were inspected at 390px. A 300-character unbroken public token exposed overflow; post titles, bodies, comments and replies now wrap without truncation. Final narrow-view check: viewport390, scrollWidth375.

Dashboard community reads now require server confirmation instead of accepting an empty cached fallback. Unknown/loading/error states are explicit and the last confirmed dataset is preserved on failure. A manual refresh restarts the connection before re-reading. A controlled blocked-read test preserved the old rows, changed a row independently on the server, and verified that manual retry fetched the new version. Legacy user-report mirrors are kept in a separate read-only details panel and cannot overwrite authoritative community reports. The mirror fixture remained separate while the canonical report count stayed one.

Validation: 508/508 regular tests, lint and emulator build pass. 20 new own-edit actual-handler checks and all 15 r33 actual-handler checks pass. Cases include permissions, idempotence, replacement history, stale/deleted/missing targets, failed reads and atomic audits, and approval-versus-edit/replacement races. A successful candidate staging race correctly returns202 rather than200; the assertion now checks one successful outcome and one409, plus the resulting public/private states. All52 emulator/rules tests pass. All fixture data and accounts are synthetic and local.

No additional API functions, rule or role changes, production reads, push, deploy or publication. Firebase/update identity remains unchanged. No retrospective content scan or automatic warning/strike/mute/ban policy, escalation threshold or appeal policy is implemented. The frozen21-row score remains11/21=52.38%,4done14partial3notdone. These review extensions do not change the denominator.
