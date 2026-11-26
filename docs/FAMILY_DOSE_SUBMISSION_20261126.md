# Shared medication logging, November 26

This batch repairs the existing end-user shared-dose record flow, not clinical advice or a new dosing policy.

- A current server-backed log snapshot and current family membership are required before recording. Loading, cached-only and failed sources are visible and block recording. An explicit reload is available. Old family state is cleared on source changes and callbacks from disposed subscriptions are ignored.
- An in-memory synchronous lock blocks repeated submission while a write is pending. The inputs are disabled during that attempt. Confirmed own writes are added to the local duplicate-warning view until the realtime stream catches up.
- Duplicate confirmation is bound to the child, medicine, entered values and last conflicting log. A changed target/entry removes the old warning; a newer conflicting log requires review again.
- Failed acknowledgement is not assumed to mean no write happened. Recording stays blocked until explicit source reload; the entered draft is retained and the user is told to check the log first. This is not automatic retry or server-side idempotency.
- Late acknowledgement after changing child does not clear the new context's draft or show a success for that context. Success says the record was saved, not that a push notification was delivered.
- Existing prescribed user values, duplicate-warning interval, roles, Family Pro policy, backend, rules and records remain unchanged. No production queries or writes were made.

## Evidence

Actual FamilyHousehold component bundled with isolated Firestore/auth stubs: loading and cache fences; pending repeated click; exact saved payload; duplicate warning; changed child; newer conflicting log; source failure/reload; uncertain write failure with retained note; late response after changed child. Captures at320px inspected: pending, warning and source-failure/retry. CSS uses the production build. Stub notice output is checked programmatically, not presented as native notification evidence.

Regular tests1188, lint and production build pass. Five focused regression tests retain the source fences and duplicate behavior. Portable local proof: `node harness-local/family-dose-build.mjs` then `node harness-local/family-dose-proof.cjs`. No native provider, physical phone, cross-device atomic duplicate prevention or every family operation is claimed. Shared log subscription remains the existing unbounded query, unchanged in this batch. B1/A1 broad scope remains partial.

## Review correction

Independent review found two insufficient initial fences before staging. Both are repaired: an uncertain-write per-family latch cannot be cleared by ordinary stream updates, only deliberate reload with a server/nonpending snapshot. Separately retained confirmed local IDs survive stale snapshots and are retired only when a current server snapshot includes them. Changed-away successful responses retain their original record in that map without changing the visible context's draft. Actual component proof includes stale stream after confirmed write, a stream arrival after failed acknowledgement still blocked, explicit reconciliation and changed-away/back duplicate warning. Family and logs both process metadata changes and pending local writes do not qualify as current source acknowledgement.
