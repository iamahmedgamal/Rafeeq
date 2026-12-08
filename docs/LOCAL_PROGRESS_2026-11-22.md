# Local execution delta, 22 November 2026, 12:46 Cairo

Frozen denominator: docs/ACCEPTED_SCOPE_BASELINE.md, 21 rows. Historical baseline retained unchanged.

## B5: DONE-LOCAL, not published

Implemented in AdminCommunity.jsx:
- Read-only per-post comment history, including deleted and user-deleted comments.
- Lazy 50-comment pages and cursor continuation.
- Older posts beyond the first80, cursor-based80-post pages. Search/filter scope explicitly says loaded posts.
- No rules, role, Firebase or signing configuration changes.

Verified against local Auth/Firestore emulators and actual handlers/rules:
- Admin UI restored hidden post, then deleted it. Stored active then deleted confirmed by emulator reads.
- Report dismissal stored resolved and restored its post to active.
- 81-post history paging and52-comment paging exercised.
- Mobile390px and desktop1280px actual pixels inspected.
- Actual user self-delete for post and comment preserved body, stored deleted_by_user and deletedByUser=true. Admin read200, ordinary read403. Separate limited staff deleted-comment read403 and moderation403.

A discovered lifecycle bug was fixed in api/community.js: only active posts accept comments; replies also require an existing active parent comment in that post. Before fix a self-deleted post accepted comments200, after fix400. Eleven actual-handler lifecycle cases passed: active positive, hidden/hold/deleted/deleted_by_user negatives for posts and reply parents, plus missing reply parent404.

437 unit/regression tests pass and lint clean. Local emulator build succeeds. Public release/real device remain unverified. No production reads, push, deploy or publication.

Suggested status-method score with B5 partial -> done:8.5/21=40.48%. No other row changes. This is a status method, not effort/product readiness.

## Cards proof, no row closure

Seeded published starter cards render through actual public gallery selectors. Actual generated dimensions:1080x1080,1200x675,1080x1920,1080x1350. Arabic copy, attribution, footer and mobile bounds visually inspected. Download/share/native export remains unverified.

## 12:58 update

Main accepted A2 UNVERIFIED -> PARTIAL after actual UI add, income, custom category, reload and delete proof. Status score9/21=42.86%. Quran/audio/microphone and real-device behavior remain open.

Expense history bug fixed: older transactions beyond first8 can now be exposed and deleted, accessible delete names added, month switch resets display count. Actual UI10-current+1-older-month proof passes, including deletion of oldest current entry and correct month filtering.

B6 whole-family export replaced JSON with optional collapsed local XLSX export. Eight sheets: notes, members, medicines, recorded doses, marked vaccines, temperature, growth, labs. Lab photos are not embedded, explicitly disclosed. No cloud upload, no advice, no inferred future-dose timetable. Selected-person medicines-only XLSX remains separate; image preview remains available.

Actual browser buttons downloaded both XLSX files. Whole-family SHA25643b54bb061b1cbf08bda47f7d8ffd4db8e4b98c83c91f688d470ab9730915e4b; selected-person SHA256805eeb2a35e76823a1688c80cccb173bf3129436813af554747932d76b203ca3. Bytes match independently generated expected fixtures. Whole-family workbook opened in LibreOffice and all8 PDF-rendered pages inspected. Browser image preview opened and inspected. Android native save/share not verified, tracked under A13.

Actual feed privacy proof: author UI delete removes post immediately and after reload. Fresh unrelated ordinary user sees active control posts and no deleted post or author tools. Earlier rank screenshots used a freshly seeded active post whose misleading synthetic title mentioned a deletion scenario; no self-delete script ran in that rank session.

439 tests pass, lint/build clean. B6 completion proposed to main, not included in the last accepted9/21 score until parent accepts. No change to frozen baseline denominator.

## 13:02 accepted checkpoint

Main accepted B6 DONE-LOCAL at12:59 and A11 UNVERIFIED -> DONE-LOCAL at13:02 after inspecting the workbook pages and rank/motion evidence respectively. Score10.5/21=50%:3done,15partial,3notdone. A11 validates existing rank badge/motion implementation, not a new feature or broader cosmetics completion. A13 native Android/save/share and other partial gaps remain. No release permission changed.

## 13:05 local data/editor corrections

Microbus inventory resolved:57 rows comprise47current-shape +10legacy area/lines rows in the same source array. Existing legacy route text now displays and searches; area text is preserved and filters without assigning a new city. UI keys unique. Three exact repeated names retained rather than merged without place evidence. Count now says records with a reference-data caution. Actual local app search and Giza filter inspected at390px. No new operation/fare/source verification, no row-status change.

App-content validation now rejects calendar-overflow source dates and inherited object-property names as content kinds. These previously bypassed the expected invalid-data fallback. No write path, permission or role changes.

## 13:09 user-profile editor correction

Actual local dashboard search by username opened the intended synthetic profile. Found an editor/API shape mismatch: stored customTag is an object, but the text field used the object and saved a plain string. Any profile save could therefore clear its existing tag. The input now edits the label string and sends the expected object while preserving existing colors. Explicit blank still clears a tag. Max label30 matches API.

Actual dashboard save changed the synthetic display name from Reporter to Reporter QA. The real local community handler returned success; direct emulator read confirmed the new display name and the unchanged tag label/bg/text. Screenshot inspected. External HTTPS blocked; API calls redirected locally. No real user account read/changed.447tests pass, lint/build clean. B3 remains partial, chat and broader search fields still need actual flow checks.

Next findings to investigate: user360 participation count is limited to10 loaded posts but its header does not say sample. Broader dashboard tab audit and content coverage remain open. No publication or production check permitted.

## 13:11 User360 sample-count follow-through

Corrected the misleading header: loaded posts, payments and tickets now say sample. Posts show their10-row cap and no guaranteed chronological order. Ticket listener tracks confirmed load/error state; ticket/payment failures or missing permissions no longer present zero in that header. Actual fresh synthetic dashboard shows10 sampled posts,0loaded payments,1ticket. No query/role/rule changes; only ticket read-state tracking and presentation. Latest dashboard screenshot inspected.448tests pass, lint/build clean.

Continuation: keep frozen21-row accepted score10.5/21=50%. Do not publish/push/deploy or read production. Root working tree remains /downloads/rafeeq-successor, version2.10.7/build299. Next useful actual tests: remaining user-search keys and two-way local support chat. Broader B1/B2/B4 open. B2 AdminAppContent still emulator-only pending publish-path decision; do not silently remove its gate. No active services after tests.

## 13:25 support/search follow-through

Actual AdminUsers UI passes five independent search keys: display name, username, email, UID and device, each isolating one synthetic record; missing query returns0. Screenshot inspected.

A clean ticket created through the real app has one initial bubble. Two-way staff/owner replies pass and closing keeps history while removing the owner composer. Double create/reply clicks produce one write each. Closed-owner POST and unrelated GET return403.

Owner replies now use one atomic batch for message + ticket status. Pending locks stop rapid repeats; drafts clear only after commit and are retained on error.450regular tests initially passed. Added isolated emulator tests for atomic success, closed rollback/no partial write, unrelated denial, and the known read-receipt defect.5tests pass with unchanged rules.

Support list/thread now distinguish loading, cached, confirmed and failed reads. Each list source is keyed to owner UID and each thread to selected ticket, preventing stale rows from being carried into a different selection. Server-unavailable actual UI shows an incomplete/cached warning, not a false no-conversations claim. Removed country inference from timezone in new support tickets, timezone alone is not physical location.

Read receipts remain blocked for answered/closed owner tickets under existing rules. Main explicitly kept that rule gate intact at13:14. Found an extra client retry loop caused by optimistic unread=false followed by rejected-write rollback. Guard now attempts the existing read receipt only for open status, which the unchanged rule allows. Same clean two-way run dropped from repeated ticket-update rule evaluation errors to0; owner reply commit cleared its draft. This does not solve answered-ticket mark-read and does not change rules or reopen a ticket on read.

452regular tests pass; lint/build clean;5isolated rules/atomic tests pass. Latest source snapshot r28, score unchanged10.5/21=50%. No production reads, API-count/roles/rules/config/signing changes or publication. No active services.

## 13:30 analytics truthfulness corrections

Presence count now excludes future/invalid timestamps and ages out locally every30seconds even without a new backend write. This is a local clock recomputation, no extra reads. Metric says recorded last appearance within3minutes rather than guaranteed connected now. Actual synthetic UI with recent/stale/future rows showed1; advancing the local test clock4minutes and waiting for the timer showed0 without a server write. Both screenshots inspected.

Legacy provider metadata is now unknown when absent. Email alone no longer invents Google status, nor missing email a guest. Unknown is filterable; actual legacy-email record appeared only as unknown. FirstSeen chart now says first appearance in app records, not account creation. Future Auth creation/login times no longer count as recent. Active/dormant user filters now share the valid-past activity window and do not class future/missing dates as active.

Updated the older analytics test that had encoded the unsupported legacy-email assumption.456/456regular tests pass, lint/build clean. No production/Auth reads; local Auth fallback failed honestly in the mocked UI and its source warning remained. Full B4 verification remains partial, including linked-provider interpretation and broader live definitions, which are not cleared by these fixes. Frozen score remains50%. Latest recoverable snapshot r29. No services running.

## 13:43 approved receipt fix and content-draft safety, r30

The owner's 13:33 approval specifically lifted the local rules gate for own-ticket unreadUser true-to-false only. Added that branch without changing existing role gates or status/reply rights. Actual answered and closed tickets clear unread while preserving status/history; the closed composer stays absent. Other-user/unauthenticated writes, field changes/deletions, reversal and closed replies remain denied. Full emulator suite passes52/52, including8receipt/atomic checks.

Client acknowledgements are keyed to owner/ticket/reply version. A denied optimistic write gets no automatic loop; a visible error offers explicit retry. Test-only denial in a disposable emulator kept the ticket closed and unread; restoring the normal rule and pressing retry cleared unread without reopening. All four actual mobile states inspected. Production is untouched.

Content editors now retain save/revert feedback after reload. Site drafts reject missing train numbers, duplicate numbers, non-HTTPS sources and impossible calendar dates instead of silently dropping/overwriting information. Actual duplicate attempt preserved the original saved row. App content has an explicit reload action and its successful save/revert text remains visible. Actual dashboard screenshots inspected. App-content production publishing remains gated to emulator builds, with no change to the unresolved versioned/plain write-path decision.

Regular tests461/461, lint clean, emulator-targeted build clean, full rules/emulator tests52/52. No services remain. API functions remain12. Frozen21-row score is still10.5/21=50%; no broader B1/B2/B3/B4 closure is claimed.

New13:33 and13:37 scope is recorded separately in LOCAL_EXTENSIONS_2026-11-22.md: support sent-reply editing without a customer badge, community edited transparency, staff username exceptions and reserved-name/abuse-review expansion. Still pending, not included as completed in r30. Support thread edits require an existing server endpoint action because their client rules are create-only; do not extend rules under the receipt grant. All Rafeeq work remains in this one source tree.

## 13:53 support sent-reply editor, r31

The owner's13:37 clarification is implemented for recorded own staff replies in support, without a customer-facing edited badge. Existing community endpoint now has admin_edit_support_reply, requiring the existing tickets permission. Thread client rules remain create-only; there is no extra rule exception or API function. Another staff sender, customer message or unattributed legacy reply is not editable through the new action. Legacy replies lacking a recorded staff identity remain read-only rather than guessed.

The server checks expected text and document updateTime, changes only thread text and the latest-message list preview when applicable, and creates an append-only private auditLog containing original/replacement text and actor. Audit time is a Firestore timestamp, consistent with existing audit ordering. Original message time, status and unread state do not change. Older reply edits do not replace the latest preview. Audit read remains owner/superadmin-only under unchanged rules; customer and ordinary ticket staff are denied.

Eight actual-handler integration checks pass with local Auth/Firestore: positive own edit on closed/unread ticket; other actors denied; legacy/customer reply denial; stale/no-op behavior; older-preview preservation; forced concurrent editors save exactly one result and one audit; forced audit collision rolls back text and preview together; customer reads replacement but cannot see audit or directly edit the thread. Firestore stale updateTime returns HTTP400/FAILED_PRECONDITION, now mapped to409 rather than a generic503. No partial save was observed.

Actual dashboard editor form, saved staff bubble and customer replacement view inspected at mobile width. The customer has no edited badge or exposed edit fields.467regular tests pass, lint/build clean. No service remains. Publication/production gates intact. Baseline B3 closure is being reported as a recommendation for the reviewed profile/search/support-chat flows, not as a wider dashboard/role/device completion claim. New username and moderation additions remain separate pending work.

## 14:05 username exceptions and protected names, r32

Main accepted B3 DONE-LOCAL at13:53 for the frozen profile/search/support-chat criterion, after inspecting the evidence. Accepted score is now11/21=52.38%,4done14partial3notdone. The baseline file is unchanged; the new username/moderation extensions are not extra denominator items.

Existing authorized staff can assign1–64 ASCII letters/digits/underscore through User360, without silent truncation. This is a bounded engineering cap, not a Firebase storage limit. Invalid, empty replacement and65-character names are rejected. Ordinary new choices keep configured minimum and20-character maximum; an existing assigned short/long name survives unrelated owner profile edits. Onboarding, posts/comments, leaderboard validation, mention rendering/notification and reply metadata accept the exact assigned identity. Long labels and mentions wrap within mobile width.

Fixed a necessary identity consistency bug: own-profile saves previously wrote the profile before a separate registry write whose failure was ignored. Both own and staff changes now commit profile and name claims atomically with preconditions. Old claims are deleted only if owned by that UID and at the verified version. Availability read errors do not count as availability. Staff name changes include a private timestamped audit. Concurrent claim losers keep their old profile and old claim.

12 actual-handler integration checks pass, including privileged vs ordinary/limited roles,1/64-character assignment, owner preservation, ordinary limits, protected/default/custom/distinguished names, duplicate ownership, privileged and ordinary races, failed atomic profile/registry commit, unavailable registry, preserving another UID's old mapping, short/long posting/commenting and exact long mention delivery. Existing holders are not confiscated or renamed. The protected set includes92 core/role/support/platform and distinguished names, spoof families, repeated/sequential handles and configured additions. Personal names are not blanket-reserved.

Actual mobile User360 name assignment, owner unrelated-name save and community display/mention inspected. Full64 characters persisted; tag colors/label were retained; no horizontal overflow. One combined QA run correctly hit a fixture collision because a previous suite still owned the short handle; rerunning the UI in a fresh emulator passed. It was not treated as permission to seize that handle.

473regular tests pass; lint/build clean. No additional rule/role changes or API functions; no production reads, live assignments or publication. Review-first abuse expansion remains the next pending extension.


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

## 15:17 B4 analytics truthfulness checkpoint, r35

Selected original B4 after r34, without extending moderation. Auth linked memberships now count every linked provider once per account, independent of array order. Empty metadata does not invent anonymous/password status. Membership percentages use loaded account count and explain overlap. Auth activity uses the freshest valid past timestamp; failed deletion aggregates are unknown rather than zero. Bounded paging validates records and deduplicates UID rows.

Overview charts use Cairo calendar days, reject future events and retain distinct DST buckets. User activity ages on a local timer. Ten in-screen metric definitions expose sources and sample limits. Push shows actual linking-record count, not a cross-collection coverage guess. Overview AI latency averages use only valid samples. Unlike usage metrics no longer have misleading percentage bars.

Referral analytics now use server-confirmed ledger rows. Current reward rates never fill historical bonuses; explicit zero stays zero, missing awards remain unknown with a known subtotal, and old profile counters are shown separately. Missing-profile inviters remain included. Failure is explicit, not empty success; manual reconnect/retry was tested. No reward settings were saved or policy/entitlement changed.

Final checkpoint proof: 526/526 regular tests, clean lint/emulator build, six actual-account-handler permission/source/privacy checks, all 52 rules tests, and real narrow/wide UI proof. Visual review caught a misleading membership denominator and a misplaced definitions screenshot; both were corrected and the updated images inspected. Local activity aging and failed-read recovery passed in the UI. Every fixture is synthetic.

B4 remains PARTIAL. Detailed AdminAI usage still has separate window/mean/status and conversation-count definition faults documented in B4_METRIC_REVIEW_2026-11-22.md. Frozen score remains 11/21 = 52.38%, 4 done, 14 partial, 3 not done. Existing production-read, release, free-plan and identity gates remain.
