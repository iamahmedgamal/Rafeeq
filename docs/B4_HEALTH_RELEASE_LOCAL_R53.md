# Health and Release truthfulness, r53 local checkpoint

22 November2026, Cairo. Source-only accumulated checkpoint. B4 remains PARTIAL and the accepted score remains11.5/21=54.76%,5DONE-LOCAL/13PARTIAL/3NOT-DONE. No publication or production configuration change was made.

## Local changes

### Health review evidence

`src/admin/serviceReviewStatus.js` replaces the generic governance-date classification in `src/AdminHealth.jsx`.

- A field review requires a valid nonfuture ISO calendar date, a nonempty list of checked fields and a safe HTTPS source.
- Age uses Cairo calendar days. A review older than90 days is old. A more recent review is still only a scoped review, never a whole-record fresh/green claim.
- Missing, future, invalid-date and insecure evidence require verification. A valid legacy record date is shown only as a historical reference.
- Checked fields, unresolved fields and the existing unverified flag are retained. Expandable details name the fields and provide the qualified source link. Readable Arabic names replace known internal field keys; unknown keys remain intact.
- Phone layout stacks the service name and status. ISO dates have their own bidirectional-isolated, nonwrapping line.
- No service/governance data, official fee, eligibility fact or source date was rewritten to improve a badge.

### Release settings and metrics

`src/admin/releaseMetrics.js`, `src/admin/AdminGrowth.jsx` and the publication banner in `src/admin/AdminOverview.jsx` now provide:

- Strict version/build/HTTPS/notes validation. Android metadata also requires the existing package identity, a usable optional publication date and a numeric optional workflow identifier.
- Site manifest metadata is explicitly not proof that an APK was published. Existing saved settings are not silently replaced by manifest defaults. Manifest sync remains an explicit action.
- Server-confirmed initial settings read, source error and retry. Pending, failed and malformed reads block editing, save, sync and announcement. Invalid forms also block save/announcement. A failed read is not permission to write defaults.
- Bounded loaded-record metrics, not install/person/device totals. Missing builds are explicit. No valid minimum means inapplicable; failed/unloaded sources mean unavailable; a successfully loaded empty sample can yield zero.
- Version percentages use every loaded record as the denominator, including records without a version/build. Three known versions among four records each show25%, not33%.
- A stale loaded flag cannot reuse a Release sample while its source is pending or failed.
- Overview provider/platform/version lists distinguish an unavailable user source from confirmed empty data. This was a focused source-state correction found while inspecting final evidence, not a replay of the earlier full overview/referral audit.
- Existing update mode, minimum, false values, unrelated settings and merge behavior remain preserved in the verified local save.

### Notification result wording

The unchanged notify handler counts FCM HTTP-success responses for selected tokens. It does not receive a device-delivery receipt. Release and self-test messages now describe accepted requests and explicitly do not claim delivery or unique-device counts. No real notification was sent.

## Executed verification

| Check | Result |
| --- | --- |
| Regular suite on final source |642/642 passing, no failures/skips |
| New Health tests |5 passing |
| New Release/source/notification tests |8 passing |
| ESLint |Pass |
| Production build |Pass, existing chunk-size advisory only |
| Explicit emulator-only build including the actual components |Pass |
| Actual-component UI proof |Pass after fixture/script corrections |
| Earlier rules/handler suite |73 passing at r52; not rerun here because rules and every API/server file remain byte-identical |
| Production reads/writes, real FCM or deployment |None |
| New native run or physical-device claim |None |

The UI proof is not a mocked replacement component. It renders the actual Health, Release, Overview and notification components with their real shared styling. Auth and Firestore use isolated local emulators. The bounded user props and published-release/FCM HTTP responses are clearly synthetic fixtures; they are not production analytics or an actual release/delivery check.

The first run found the test account had not been marked verified, so rules correctly denied its synthetic save. The next found a test-step Promise invocation error. Neither was papered over by changing product permissions. The fixture account was verified locally and the script was corrected, after which the complete proof passed. A later focused denominator and malformed-source extension also passed with the final source.

### UI cases actually exercised

1. Exact47 current service rows, without whole-record fresh/green claims. Driving/passport field scope and unresolved fields remained visible.
2. Current unknown service with a clearly historical reference date, not a new check.
3. Four clearly marked local-only boundary records: old, future, invalid-date and insecure-source evidence. These were appended only in the test page after checking the real47-record inventory.
4. Health at1280,390 and320 pixels, light/dark, without horizontal overflow. Final inspected pixels include complete date lines and readable expanded field scope.
5. Pending settings server read with disabled inputs/save/announcement/sync, followed by forced failure, explicit retry and recovery of saved values rather than manifest defaults.
6. Unloaded/forbidden user data, a3-record sample with2known builds/1unknown/1below minimum, a4-record version-percentage denominator including an unknown record, and confirmed-empty zero.
7. Emulator-only save preserving an unrelated sentinel, false, zero and the existing mandatory update mode.
8. Invalid manifest and malformed settings, with visible unavailable states and blocked unsafe actions. No render crash or vundefined claim.
9. Overview wrong-package/unsafe release metadata rejected; valid synthetic metadata accepted. Its provider/platform/version lists show source failure rather than confirmed emptiness.
10. Exactly one local notify-stub request. The actual self-test UI says FCM accepted2 requests and explicitly does not confirm delivery or unique devices. No real FCM call occurred.

## Evidence files

The checkpoint includes the PNGs under `docs/evidence/b4-r53/`. Each name begins `rafeeq-b4-`. The decisive groups are:

- `health-desktop-scoped`, `health-mobile-scoped`, `health-mobile-unknown`, `health-old-fixture`, `health-narrow-dark-future`.
- `release-initial-delayed`, `release-read-failed`, `release-users-unavailable`, `release-desktop-sample`, `release-mobile-sample`, `release-confirmed-empty`, `release-version-denominator`, `release-saved-inapplicable`.
- `release-invalid-manifest`, `release-narrow-dark`, `release-malformed-settings`, `notification-acceptance`.
- `overview-invalid-release`, `overview-user-source-failed`, `overview-qualified-release-fixture`.

Final pixels in those groups were inspected. The extra final-page PNG is a duplicate terminal screenshot, not an additional test.

## Reproduce locally

From the source root, with dependencies and the local browser/emulator prerequisites installed:

```sh
npm test
npm run lint
npm run build
node harness-local/build-b4-qa.mjs
npx firebase emulators:exec --only auth,firestore --project rafeeq-22196 'node harness-local/b4-health-release-proof.cjs'
```

The explicit QA build writes to `/tmp/rafeeq-b4-dist`, serves on loopback8803 and uses emulator ports8085/9099. Do not deploy this QA build. The normal production build has no test-page input or emulator flag. The test harness closes its browser/server and the emulator command shuts down the emulators.

## Limits and next scope

This closes the identified Health/Release findings, not every B4 metric family, every dashboard operation or production-data validation. Cross-family refresh retention and stale-value wording have not been proved end-to-end; the parent data loader can retain previous values while a reload is pending. Release now rejects that sample state explicitly, but this is not a claim that every other card does so.

The separate B1 operation/scale gaps, broader editable data/source gaps, current-source signed APK, physical-device/background/notification/audio/camera/widget checks and broader random freezes remain. r52 stays immutable. C1 acceptance and the narrow independent community PASS are reconciled in current readiness; neither was re-audited here. All12 API entry functions, rules, Firebase/signing/update identity and existing role/entitlement/Vault configuration are unchanged from r52.
