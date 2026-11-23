# Active analytics acceptance, 23 November 2026

Private post303 work. This is not a production data audit or a new completion denominator.

The original B4 request is accurate dashboard analysis, including registered accounts and current activity. B1 separately owns all dashboard operations and scale. B4 needs every active metric family checked, not merely the main cards.

## Inventory of current active metric families

| Family | Source and meaning | Guard / acceptance |
|---|---|---|
| Google / linked accounts | Auth up to 20,000 deduplicated UIDs; linked memberships overlap. Fallback saved provider in latest 1,000 application records | No email/empty-metadata inference; server forbidden/malformed distinct from zero; original r35 and current regular suite |
| Guests | Explicit anonymous saved provider in application sample | Missing provider stays unknown, not guest |
| Activity / presence | Valid past lastSeen or firstSeen in loaded sample; presence timestamp within 3 minutes | Local 30s aging; future/invalid excluded; no connectivity guarantee |
| Daily activity / first appearance | Cairo calendar days; latest 5,000 events within 90d and application sample | Future/invalid excluded; firstSeen not signup. Landing-visit summary now uses same time rule |
| Install / download | Install events, GitHub latest-release asset download count | Not installed devices or unique users; unavailable has no invented zero |
| Platforms / versions | Loaded application sample | Denominator includes unknown metadata. Bars now scale to explicit denominator consistently with text |
| Pro / payment summary | Profile flags; latest 200 non-test activated/code_sent requests with positive EGP/USD amounts | Separate currencies; Pro flag not entitlement check; source readiness guards |
| Payment aging | Server count of review statuses older than 2d; missing-index fallback latest 500 old rows | Full fallback page is lower bound, even at zero; failure is unavailable |
| Overview review queues | Independent server counts for permitted collection/statuses | Not bounded ticket list counts; unavailable is not zero |
| Support queues/history | Latest 300 tickets in Support, latest 150 in main user context, latest 500 in Campaigns | Scope now explicit, not full history; permission/read failure guarded |
| Push / campaigns | Token documents and accepted FCM requests | Not devices, valid permission, delivery or unique people; stale samples cleared before reload; revision guards |
| AI overview | Latest 100 log records | Latency denominator valid numeric nonnegative values only; null average when no sample |
| AI detailed usage | Bounded server ISO log sample; explicit browser fallback latest 1,000; 7x24h summary / Cairo 14d chart | Future/invalid excluded; missing flags not successful Gemini; source failure not zero; revision guards |
| AI conversations | Loaded conversation IDs and retained stored message counts, up to 60 messages/conversation | Not people/all history; unknown identity distinct; bound/search scope shown |
| Referral ledger | Latest 1,000 rows, registered non-self complete identities | Missing historical bonus unknown; current rate never applied backwards; profile counters separate; pending refresh clears ledger, unconfirmed profiles excluded |
| Release adoption | Latest 1,000 application records, known/unknown build count | Missing minimum is inapplicable; server settings readiness; manifest not publication proof |
| Content-review / price health | Field-specific source/date/checked-field evidence | No generic date or docs review turns fees green; unsupported/future/stale evidence explicit |
| Promo codes / redemptions | Latest 80 codes / 40 redemptions | New confirmed-source states, denial/retry/ready/empty distinction, no unverified export; revisions prevent old read overwrite |
| Community / radar counts | Loaded posts/reports/profiles/moderation and 80 radar queue / 20 versions | Bounds now explicit, not whole-database totals; no new actions or reward rules |
| Exported dashboard summary | Server-aggregated counts and labelled payment sample | Unavailable null, privacy-minimized fields; no personal/contact content in summary |

## New defects repaired

Source failures in promo/redemption lists previously rendered confirmed empty and allowed empty export. Campaign refresh retained old rows during failed reads and falsely described token docs as enabled Push/device reach. Price health treated generic dates as evidence of current fees. Referral refresh retained ledger/profile metrics while new reads were unconfirmed. Landing visit summary counted future/invalid events despite charts excluding them. Explicit-denominator bars could be full width while their text reported a small share.

## Limits

The normal app/user operational B1 criterion, full data editing B2, physical Android A13 and broad random-freeze A1 remain independent and open. No production notifications, entitlement changes, payment decisions, content publication, roles or customer records were changed. All QA mutation uses isolated synthetic local records.

## Decisive new proof

- `harness-local/sprint-metrics-proof.cjs` uses actual components and local Auth/Firestore with external traffic blocked. It exercises promo/redemption denial and retry, disabled unverified CSV, audience stale-refresh invalidation, accepted-not-delivered notification wording, future/invalid landing events, price-field review truth, unconfirmed referral profiles, malformed Auth fallback, AI valid/malformed/confirmed-zero, and bounded Support/Community/Radar rendering.
- `harness-local/sprint-integrated-proof.cjs` navigates the real dashboard into subscriptions/campaigns/prices/referrals and the real customer app into Family. It verifies mounted results, overflow, independent vaccine evidence, retained note/tick and zero content-publication commits.
- `harness-local/vaccine-evidence-proof.cjs` renders the actual Family component at390/768/1440 with retained synthetic historical ticks and notes. It inspects all12evidence rows and the important product distinctions.
-733regular tests,79rules/handler tests, lint, production build and production dependency audit0passed. The standard preexisting bundle-size warning remains. No release build/version bump or production mutation is part of this private checkpoint.

## Acceptance proposal

B4may move from PARTIAL to DONE-LOCAL only after parent review of this inventory and evidence. It does not mean production numbers were independently counted, nor close every administrative action in B1. Accepted score at preparation remains57.14%; if B4is accepted,6done/13partial/2notdone gives59.52%. No other row promotion is proposed.
