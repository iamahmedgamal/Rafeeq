# B4 analytics acceptance ledger, November 26

## Bound and verdict

Original fixed row: Analytics truthfulness (registered vs active now, metric definitions). Original November 22 dashboard request used analytics, registered and active-now as examples, not an exclusive list. This ledger is an evidence map, not a new denominator or a user approval record.

**B4 remains PARTIAL / UNVERIFIED as a whole.** Source/definition logic and deterministic failures have local coverage. Production numeric reconciliation has not been run. The current presence input is deliberately unavailable, not a working live census. Naming that boundary does not close the requested active-now outcome.

Previously tested definitions below are reconciled once, not presented as newly implemented. This batch changes provider-counter validation across Overview, shared dashboard counts, Products and Health, plus the missing/ambiguous APK asset distinction.

## Source/window/definition ledger

| Family and visible location | Source and bound | Meaning and exclusions | Evidence / remaining gate |
| --- | --- | --- | --- |
| Google accounts, linked providers, Overview | `/api/account` auth_stats, bounded server Auth traversal; byProvider memberships | Account counted once per provider. Linked-provider percentages can sum above 100%. Truncated response says sample. Fallback is saved method in loaded app-user records, not authoritative registration history. | metricDefinitions, server/_adminStats; analyticsDefinitions, analyticsDataBoundaries. Live server total vs dashboard not reconciled. |
| Guest count | users ordered lastSeen desc, max 1000 | Explicit anonymous saved provider only; missing email/provider does not imply guest. | analyticsTruth and analyticsDefinitions. Sample only, not all visitors. |
| Active 24h/7d/30d, Users and Overview | Same 1000-user sample; lastSeen, or firstSeen when lastSeen absent | Rolling intervals; future/invalid timestamps excluded. Not live connection. MAU stays 30d regardless of daily-chart selector. | analytics helpers/tests; existing labels. Production sample not reconciled. |
| Recent presence / online | recentPresenceCount accepts dated rows with a 3-minute window | Not a proof of connection. Current Admin deliberately resets presenceRows to null and never fills it, so display is unavailable. | Source inspection Admin.jsx. **Unresolved active-now data path**, not counted complete. |
| Firestore users total, event total, install events, token documents | getCountFromServer on users/events/install-filter/fcmTokens; explicit request and permission gates | Record counts, not people, devices, current installations or deliverable notifications. Only nonnegative safe-integer responses accepted. | New metricCounts tests and existing source-state tests. Production totals not reconciled. |
| First-seen and event charts | Loaded users; event chart newest 5000 ts records within 90 days | Cairo calendar days, 7/30/90 selection; firstSeen is not account creation; event counts are not unique users; future dates excluded. | analyticsTruth, analyticsDefinitions. Live query cap/window not exercised here. |
| Landing visits | Same 5000-event/90d sample, p = landing_visit | Events in rolling 90d, not unique visitors or complete web analytics. | Overview and analytics helpers. |
| Platform and versions, Overview/Users | Loaded 1000 users; version list top six | Percentages from loaded records, not all installs. Missing attributes remain outside named categories. | Source labels, releaseMetrics and analyticsTruth. |
| Pro and payments | communityProfiles up to 1000; newest 200 payment requests by createdAt | Pro is stored isPro flag, not current paid entitlement. Totals exclude tests, require activated/code_sent, positive amount and EGP/USD. No currency mixing or lifetime revenue claim. | paymentMetrics, sprintMetricTruth. Live data unverified. |
| Review queues, Overview | Independent permitted server counts: tickets open, four review payment statuses, communityReports open, radarQueue pending | Exact filtered record count only on valid success. Denied, timeout, invalid, offline, missing configuration are not zero. | New actual Overview invalid/missing/offline/loading/retry/zero fixture; metricCounts and adminSourceStatus tests. |
| Latest APK downloads | GitHub latest release, exactly one asset named rafeeq.apk | Download counter for that file/release only. Not people, installations, current native build or all releases. Missing/duplicate asset is unavailable, not confirmed zero. | New metricCounts tests and actual Overview screenshots. GitHub response not probed in this batch. |
| AI Overview | Newest 100 aiUsageLogs | fallbackUsed === true; latency averages valid finite nonnegative numbers, with valid sample count. Not all historical requests. | metricDefinitions and sprintMetricTruth. |
| AI detail seven-day usage | Validated v2 server aggregate, or newest 1000 browser logs fallback | Rolling 7x24h ending at shown asOf. Source, cap and partial flag shown. Gemini/cache/fallback/errors/unknown outcomes are distinct; no missing latency as zero. Separate 14-day chart comes from loaded logs, not server total. | aiUsageMetrics and aiMetricsTruth; preexisting actual AI fixture. Live server/browser reconciliation not performed. |
| Saved conversations | Server/direct dated pages up to 150, search 500 or uid 200; all-record identity mode 150/page | Loaded conversations and identifiers, not unique people. Questions from saved window (latest 60 messages), missing counters remain unknown. Append failures retain source rows and cursor. | conversationMetricsTruth and AdminAI source labels. Not full historical-message census. |
| Referral counts and points | referrals loaded pages, dated or all-record mode; profile sample only for display joins | Registered valid inviter/invitee pairs, no self referral. Missing historical bonuses never filled from current reward settings. Points show known subtotal/unknown full total. | referralMetrics, analyticsDataBoundaries, sprintMetricTruth. No live ledger reconciliation. |
| Release sample / minimum supported build | Loaded user sample plus independently validated site manifest/settings and verified Android release endpoint | Missing builds excluded from outdated comparison; invalid/missing minimum is unknown/not applicable. Website version is not APK publication proof. | releaseMetrics tests and existing labels. Native release/install proof deliberately separate and parked. |
| Aged open payments, Health | Server count for review states at createdAt <= now minus 2 days | Missing index alone permits newest 500 old-request fallback. Full fallback page is a lower bound, including zero; other failures remain unavailable. Server counter now rejects malformed values. | paymentMetrics, sprintMetricTruth, AgedPaymentsStatus. No health probes run. |
| Content health / review-age numbers | Bundled service review/status and local dataValidation results | Static validation and recorded source/review timestamps, not proof current external content is correct or fresh. | serviceReviewStatus and dataValidation. Item-by-item factual audit remains later scope. |
| Products, published / pending suggestions | Independent filtered server counts (listed true, productCandidate true + pending) | Counts separate from loaded paginated rows. Now reject malformed count payloads. | metricCounts and source inspection. No production product writes or counts. |
| Tickets, promos, radar, automation local counters | Currently loaded paginated rows, selected sources or last confirmed report | Section-scoped operational counts, not global user/active population. Failure retains explicit failure/source state; export selection remains a separate gate. | Existing pagination/automation/report tests are not reclassified as whole B4 evidence. No operational API or production probes in this batch. |

## Batch acceptance evidence

- All 1162 repository tests pass; lint and web build pass. Existing build chunk-size warning remains technical debt, not a failed test.
- Provider counts accept numeric zero and safe positive integers; null, strings, negatives, fractions, NaN, Infinity and unsafe integers fail closed.
- APK response requires exactly one exact-name asset; missing asset, duplicate asset or malformed download counter is invalid.
- Real AdminOverview component, isolated providers, no authenticated account: no count reads before explicit request; invalid count displays unavailable; missing asset differs from zero; offline differs from zero; loading hides old counter; successful retry restores numeric zero.
- Actual 390px screenshots inspected: b4-invalid-counts-390.png, b4-confirmed-zero-390.png, b4-missing-390.png, b4-offline-390.png, b4-loading-390.png. Cards and source messages fit without clipping. This is local component proof, not signed-in production acceptance.
- Existing readAdminSource maps permission, timeout, quota, configuration, offline and invalid states. Existing pendingAdminSources clears count values and loaded flags while refresh is pending, without representing retained rows as confirmed fresh data.

## Finite remaining whole-row gates

1. Authorized read-only production numeric reconciliation at one recorded asOf: Auth provider counts, user sample plus separate server total, activity sample/window, queue counts, downloads, payment sample, AI window, referrals and release sample. Record source responses and visible values with matching scope, no production writes. Currently not run under the no-production-probe boundary.
2. Resolve active-now: retain visibly unavailable with explicit accepted scope, or implement an authorized bounded presence source and verify its timestamp/uniqueness/expiry behavior. Current null input is truthful but does not supply the requested metric.
3. Signed-in rendered acceptance for source states and metric definitions in the deployed dashboard. Static deployed-asset confirmation cannot replace this.

No owner records, grants, deletions, native release, Firebase configuration/rules, billing, signing or floating assistant changes form part of this batch.
