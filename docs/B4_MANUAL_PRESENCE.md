# Manual recent-presence reader

## Outcome and limits

Restores a bounded recent-presence read without restoring the global unbounded listener removed by the November25 read-budget mitigation. Uses existing `presence/{uid}` records and existing staff-read rules. Existing app heartbeat remains unchanged (initial ping and every60s, keyed by account UID). No schema, policy, permission, configuration, write or background read added.

Separate manual button, not the general Overview load. Query: ts >= captured asOf minus180000ms, orderBy ts desc, limit201. First200 documents form the sample, extra document only detects a partial result. Unique account UIDs, not unique humans. Missing, invalid, future and expired dates are excluded. A capped sample is labelled at least N. Local30s clock removes expired entries but cannot add new records, with explicit stale-snapshot caveat and Cairo asOf. Empty success displays0; loading, offline, denied, quota, timeout or invalid source never means0. Failed refresh clears previously shown counter. No automatic retry.

Account-provider/user-activity and presence have distinct labels and sources. Overview no longer puts the permanently unavailable old global onlineCount beside the MAU sample. Other legacy peakLive settings are unchanged, not used to derive this manual count.

## Local acceptance

1164 tests, lint and web build pass. Unit boundaries: same UID dedupe, valid cutoff inclusion, just-expired exclusion, future/invalid/missing rejection, confirmed empty vs unavailable, exact200 vs201lookahead lower bound, local expiry and clock reversal guard.

Real ManualPresence component offline harness: mount produces no reads; manual empty0; capped at-least200; actual local clock expiry to0 without another provider read; offline hides prior counter; retry succeeds.390px partial and offline screenshots inspected for readable controls, timestamp, lower-bound and stale-window caveats. This is synthetic component proof, not production acceptance.

## One-shot deployed acceptance plan

After reviewed deployment, use one owner admin-home session. Do not click general Overview load or other tabs. Expected owner-role shortcut with no admins document lookup; settings/app one document read. For nonowner existing role resolution is an admins-document listener, so acceptance should stop or return to main rather than assume a one-off role read. AdminOverview also independently requests the existing read-only Android release metadata endpoint on mount; this is not a health probe or Firestore query and does not write. Record actual requests rather than hide this incidental existing request.

One manual presence query, max201 returned documents. Capture its same provider response and rendered count/asOf/cap so no duplicate reconciliation query. Inspect local expiry without network, then release session. Stop on first quota, index, permission or other provider error; no automatic retry. No heartbeat/production record writes. Provider minimum/query, rule evaluation and any billed index charges are not claimed measured or guaranteed by a document cap.

This accepts only presence source/rendered reconciliation. Other B4 metric families remain separately bounded and unverified against live numeric data. The prior broad no-production-probe restriction was an internal quota-containment choice; the user's actual restriction is necessary, budgeted use rather than waste. No blanket permission for repeated refresh, operational health probes, paid calls or writes follows from this plan.
