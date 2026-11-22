# B4 share encoding and full-dashboard refresh, r54 local checkpoint

22 November2026, Cairo. This is a source-only follow-up to immutable r53. The accepted score remains11.5/21=54.76%,5DONE-LOCAL/13PARTIAL/3NOT-DONE. B4 remains PARTIAL.

## Release bar correction

Review of the r53 four-record screenshot found an ambiguous visual: all three bars filled their tracks while each label said25%. The shared BarList used max-relative widths even when labels used a total-based percentage.

The Release distribution now opts into a new `scaleToTotal` mode. Width and label both use every loaded record as their denominator. In the four-record fixture, three known versions each occupy25% of the track, leaving the unknown record represented by the disclosed remaining share. DOM geometry and the final pixels were checked. Other BarList callers retain their existing mode; this is not an unreviewed global chart redesign.

Changed code: `src/admin/ui.jsx`, `src/admin/AdminGrowth.jsx`. The existing Release UI proof now rejects any mismatch between the25% label and actual bar width.

## Full-dashboard refresh defect: reproduced and locally fixed

The initial concern was source-grounded, not yet reproduced. A new bounded proof used the actual full dashboard entry point, its actual parent data loader, the real Overview and isolated Auth/Firestore emulators.

Before the repair, the saved-provider Google sample card, Pro-profile flag card, latest AI-log card and token-document card all retained1 during a pending batch reload. The Google/Pro/AI values lacked a pending/stale qualification. These were synthetic records, not real accounts, entitlements, AI requests or devices.

`pendingAdminSources` now invalidates the batch loaded flags and aggregate counters before any reads are awaited. The AI summary is cleared to unavailable at the same point. Cached arrays remain intact rather than being deleted, and independent realtime state is not replaced with zero. The pending-payment alert also requires confirmed payment readiness.

Manual Overview/Users refresh explicitly reconnects the Firestore connection before server reads. A failed transport had exposed a case where some query reads remained in SDK backoff after the connection returned. The tested recovery is a click on the existing refresh button, not a page reload. Initial automatic loading does not force the reconnect path.

The after-proof also checks the independent streams after reconnect: it changes a synthetic ticket from open to answered and creates a second synthetic presence record through a loopback-only fixture endpoint. Without reloading the page, the sidebar ticket badge clears and the recent-presence count changes from1 to2. This verifies that reconnect did not leave those listeners detached. The helper unit test separately confirms that invalidation does not erase their cached state. The realtime assertion concerns the sidebar badge, not the Overview's separately fetched last-request open-ticket count; that counter is not being represented as a live listener by this proof.

Changed code: `src/Admin.jsx`, `src/admin/sourceStatus.js`. Three new regression tests cover invalidation, preserved cached/realtime state and the actual loader's call ordering/reconnect path.

## Executed proof

- Before repair: loaded synthetic sources, pending reload with retained1 values, forced source failure with unavailable values, and recovery. The before-pending screenshot was inspected.
- After repair: loaded values1, deliberately held pending server reads with dashes/loading labels, forced transport failure with dashes/unavailable labels, then explicit refresh recovering the same seeded values. No fabricated zero was accepted for a missing source.
- Pending transport is held with local browser request interception, then deliberately failed. This avoids mistaking a fast failure for a pending state. The early after-test did expose query reconnect/backoff, and another attempt initially missed the too-short pending interval; the final held-request sequence passed after the reconnect correction.
- The already-existing actual-component proof also passed with share-scaled Release bars, including the measured25% geometry. Its other completed Health/source/manifest branches were not turned into new acceptance claims.
- Final regular suite:645/645 passing, no failures/skips. ESLint, the explicit local target build and the production build passed. The production build retains the existing chunk-size advisory.
- No rules or API/server files changed. The73 rules/handler result remains the earlier r52 evidence and was not rerun.
- The browser, local servers and emulators were closed after the proof. No new schedules were created.

## Evidence

New inspected images are under `docs/evidence/b4-r54/`:

- `rafeeq-b4-release-version-denominator.png`:25% labels with quarter-width bars.
- `rafeeq-refresh-before-pending.png`: actual full dashboard retaining the old1 values while refreshing.
- `rafeeq-refresh-after-pending.png`: those metrics are unavailable/loading while the new reads are held.
- `rafeeq-refresh-after-failed.png`: failed sources remain unavailable, not zero.
- `rafeeq-refresh-after-recovered.png`: the refresh button restores the source-backed fixture values.
- `rafeeq-refresh-after-realtime-restored.png`: later ticket/presence writes are received by the independent live listeners without a page reload.

Earlier r53 evidence remains unchanged in its own folder, including the historical full-width bars that prompted this correction.

## Replay

The final component proof is replayed as r53 documents. The new after-proof uses:

```sh
node harness-local/build-b4-qa.mjs
npx firebase emulators:exec --only auth,firestore --project rafeeq-22196 'RAFEEQ_REFRESH_FIXED=1 node harness-local/b4-refresh-proof.cjs'
```

The default before mode is an assertion of the old defect and is expected to reject the repaired source. It is retained for the recorded before-proof, not an instruction to regress the current loader.

## Limits

This closes the measured parent-loader pending-state defect and the Release bar mismatch. It does not claim a fresh audit of every retained-array consumer or every dashboard form, operation, metric family or source permission. The Users refresh wiring shares the corrected loader; its table/filter interaction has not received a separate new end-to-end proof in this follow-up.

B1 operation/scale gaps, remaining data editing and qualified-source work, the current-source signed APK, physical-device/background/notification/audio/camera/widget checks and the broader random-freeze report remain. No production reads/writes, reward/role changes, real notifications, new native run, main merge, hosting/rules deployment, editor activation or public release occurred. Free-only and the12-entry API limit remain unchanged.
