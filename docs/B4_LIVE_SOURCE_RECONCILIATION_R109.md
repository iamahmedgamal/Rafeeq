# B4 live source reconciliation, r109

23 November 2026, 13:27 to 13:38 Africa/Cairo. Private continuation of r108. Production inspected: v2.10.13/build305, source 2bba05284ffd29c678cf589cf6b856633e505110. No publication, API addition, settings save, notification, payment decision, user edit or fixture write occurred.

## Method and privacy

The signed-in owner dashboard at https://rafeeq-eg.vercel.app/#admin was compared with independent, bounded server reads of the underlying Firestore collections. Field projections were used. Results leaving the page contain aggregates, not user names, emails, identifiers, tokens, conversation text, codes or payment details. Auth uses the authorized server aggregate, not a second independent account census; its counting implementation and boundary tests were already checked locally. GitHub latest-release data was read separately. The source reconciliation is a snapshot, not a monitoring service.

The active metric definitions, service base, conversation metrics and release/AI helpers are unchanged between published305 and the current private tree. Private r108 referral-settings safety is separate from these historical metrics. r95 local denial/retry, null/zero, bounded sample, future-date and synthetic mutation proofs remain necessary. Live reads do not replace those tests.

## All 20 active families

| # | Family | Live source comparison and judgment |
|---|---|---|
|1|Google / linked accounts|Auth aggregate624 total, Google3, unknown621, multi-provider0, not truncated. Overview settled at3. App sample has Google2. These are distinct scopes. Auth source calculation is server-based, not independently re-enumerated from the browser.|
|2|Guests|Explicit anonymous39, unknown50 and Google2 sum to91 application rows. Overview39 matches. Unknown is not counted as guest.|
|3|Activity / presence|91 valid nonfuture active30-day records; DAU5; invalid0/future0. Presence76 records,1 within3minutes at capture. Overview91/1, Users91/5 match. Presence is time-sensitive recorded activity, not guaranteed online users.|
|4|Daily activity / first appearance|Independent daily buckets total91 first appearances and3952 events. Events by Cairo date: Nov14=247,15=350,16=477,17=736,18=620,19=556,20=271,21=449,22=177,23=69. First appearance:14=10,15=6,16=4,17=30,18=5,19=1,21=24,22=11. Dashboard chart totals91/3952 and landing331 match.|
|5|Install / download|Firestore install-event count0. GitHub latest v2.10.13 rafeeq.apk download count6. Overview0/6 matches. Neither measures unique installed devices.|
|6|Platforms / versions|91 sample rows: desktop54, Android37;75 valid recorded builds and16 without. Version distribution independently counted and matches release page, including top18/15/15. Denominator91 retained.|
|7|Pro / payment summary|3 profiles,1 isPro flag. Two eligible activated non-test payment rows sumEGP98/USD0. Overview matches. Users page Pro0 only refers to matched user/profile rows, not all3 profiles. No entitlement-validity claim.|
|8|Payment aging|Exact server aggregation using the same review statuses and ISO createdAt cutoff returns0, HTTP200. Independent two-row payment sample also has0 eligible aged requests. Production displays00 due to a React numeric-condition text child. Source count is correct. Private fix described below.|
|9|Overview review queues|Independent status server counts: tickets0,payments0,communityReports0,radarQueue21. All settled overview values match.|
|10|Support queues/history|Latest300 query returns9 tickets,all closed. Support shows0 needing reply,0 answered,9 closed. Latest150 and500 source windows do not truncate this9-row population. No ticket/thread was opened or replied to.|
|11|Push / campaigns|Token collection2;campaign sample91;history7 within15;support9 within500. Campaigns shows91 and2 once ready. No send was tested against production. Accepted-FCM-not-delivered wording remains covered by local synthetic proof only.|
|12|AI overview|Latest100 returns30;fallback12=40%;30 valid latencies average20319ms. All overview values match.|
|13|AI detailed usage|Independent latest-log read and separate server7x24h aggregate agree:30 total,18 confirmed Gemini,12fallback/errors,0cache,0unknown outcome,20319ms over30. Cairo daily buckets Nov17=5,18=20,19=3,21=1,23=1 match chart. Server sample cap2000 not reached.|
|14|AI conversations|Independent projected stored-message summary:8 conversations,2 identifiers,9 user messages,18 total retained messages,0 conversations with stored fallback,1 unknown account type. AI list metrics match. No conversation opened; no read-audit write initiated.|
|15|Referral ledger|Ledger0 within1000;3 profiles with referral codes. Page shows0 successful invitations,0 inviters,3 code holders,0 proven historical reward points. No historical amount backfilled from current policy. No reward setting changed.|
|16|Release adoption|91sample,75known-build,16unknown match. Actual settings latestBuild0 and no valid minimum. Page correctly marks unsupported-build count inapplicable, not0. Version manifest and installed dashboard305 match, while manifest is explicitly not publication proof.|
|17|Content review / price health|47 built-in services plus27 projected live overrides;independent field/date/source qualification yields1 with qualifying fee evidence,46 needing verification. Price page46/47 matches. This checks honest classification, not the correctness of all fees. Health structural counts428 locations/68schools/47services/151stations are separate local-data checks, not live official validation.|
|18|Promo codes / redemptions|Newest80code sample3,usage counters0/1/1;newest40redemptions2. Settled page3/2 matches. Review-payment page confirms no pending requests. No codes generated, exposed in evidence, toggled or exported.|
|19|Community / radar|Community sample5posts,all retained deleted_by_user;0reports;3profiles;0moderation-log rows. Settled page5/0/3/0 matches. Radar exact ordered window(createdAt)21pending,changes0,archived versions0;settled page21/0/0 matches.|
|20|Exported dashboard summary|Read-only inspection of actual mounted export inputs agrees with independent source counts:events3952,installs0,userRecords92,paymentSample size2,pending0,EGP98/USD0. Export constructor remains privacy-minimized and tested. No raw-user CSV or customer export ran.|

### Reconciled apparent mismatches

- 92 total user documents versus91 ordered lastSeen records: independent completeness read finds exactly1 missing lastSeen. This is the documented sample rule, not a lost row.
- 3 Google Auth accounts versus2 saved-provider Google app records: different systems and scopes, labelled as such.
- 1 Pro flag in all loaded profiles versus0 in matched user rows: different populations, not proof of an entitlement defect.
- The first exploratory radar query ordered by ts and returned0 because these rows use createdAt. That exploratory result was rejected. The correct production query returns21 and matches the page. It was never used as proof of empty radar.
- Several immediate page reads caught loading states. They were not treated as final zero or errors. Settled values were used for comparison.

## Discovered defect and private repair

`AgedPaymentsStatus` used `value && ...` to calculate a React condition. Numeric0 survived into the render and appended a second0 after the correctly formatted count. Changed the condition to an explicit Boolean. No money/status logic changed.

Two component-render regression tests check one numeric0,nonzero,source error,complete fallback and partial lower-bound0. The initial test harness could not resolve React from a data URL; resolved its import paths and reran successfully. The visual harness renders the actual component with synthetic0/partial0/complete0 at390,320dark and1440. Actual pixels inspected. The minimal harness lacks the app stylesheet, so its partial-fallback explanatory span is inline; it is not evidence of the app's normal layout. Production screenshots capture normal dashboard layout before repair. The zero-only component correction is not deployed.

## Verification and acceptance boundary

- 768 regular tests pass;lint and production build pass. Preexisting large-chunk warning remains.
- Previous84rules/handler tests passed at r108;not rerun for this Boolean-only render fix. No rules/server mutation code changed.
- Live overview,AI usage,release-adoption,price-health and aged-payment pixels inspected. Evidence contains aggregates. Screenshots are private administration evidence.
- Both browser sessions reported success and released. No local QA server intentionally left running.
- No score change. B4 remains PARTIAL pending parent review. This work supplies the previously missing real-source/window/count matrix for all20 families, with explicit boundaries: Auth remains server-aggregate-backed;notification delivery is neither inferred nor tested;official content correctness, broad administration B1,full editing B2 and physical Android remain separate.

## Source locations

-https://rafeeq-eg.vercel.app/#admin
-https://rafeeq-eg.vercel.app/api/account?action=android_release
-https://api.github.com/repos/iamahmedgamal/Rafeeq-eg/releases/latest
-https://github.com/iamahmedgamal/Rafeeq-eg/releases/tag/v2.10.13
-https://github.com/iamahmedgamal/Rafeeq-eg/releases/download/v2.10.13/rafeeq.apk

Read timestamps and privacy-minimized source summaries are in `docs/research/analytics-r109/`. Only aggregate outputs are retained. No authentication credential is stored in the evidence.
