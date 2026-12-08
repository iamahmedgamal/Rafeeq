# Hosting-only staged handoff

25 November 2026, 00:30 Africa/Cairo. Engineering handoff, not release notes or publication approval.

## Ready source

Branch: staging/rafeeq-webdash-landing. Application source checkpoint: 855e2684ff0a. Based on accepted web18b80c2, with five source-truth import fixes cherry-picked from the post317 work. This hosting branch deliberately excludes the native/customer bundle changes in private317 and its integrated parent branch. Those remain preserved separately, not discarded.

Compared with current remote main b70dfa2bbdaf5aced9a6793b528f2e4ce65c25c2, only nine runtime files differ:

- server/_catalogImport.js and six typed catalog safety helpers.
- src/admin/AdminCatalogImport.jsx, src/admin/sourceStatus.js.

The batch supports reviewed selected-row imports and exact rollback, prevents changed service/school/intercity/train/bus/guidance records from inheriting unrelated older checks, and distinguishes quota rejection from empty source data. This is not certification of the imported source material.

No delta to Android/workflows, Firebase identity, rules/indexes, package/dependencies, public Android version metadata, customer components, pricing policies, roles or owner records. Existing asset-input robustness is already on main, not a new landing delta. Main was rechecked read-only at 00:29, still b70dfa2.

## Exact local acceptance

- Regular tests 993/993, rules workflows 113/113, lint, production and emulator builds, production dependency audit0.
- Exact candidate31 dashboard sections at1280/320 and55 public route/interaction checks passed.
- Actual emulator review/cancel/publish/customer/rollback flows passed separately for school, intercity, train, guide and bus, with current320px screenshots. No live customer or owner writes.
- Integration runners require a fresh Auth/Firestore emulator for each synthetic fixture run. Sharing one emulator caused duplicate synthetic sign-up failures, resolved with isolated runs. Two shell timeouts interrupted runners; the affected flows were rerun in isolation and completed. These were fixture/run-control issues, not skipped product gates.
- Current visual montage inspected: dashboard import, intercity/train/guidance/bus source status and narrow dark website. Evidence is isolated synthetic state, not live acceptance.

## Stopped before rollout

No push to main, hosting deployment, Android publication, authored release notes or production records changed.

Firestore reads remain paused after RESOURCE_EXHAUSTED/429. The response did not name the exhausted quota or provide a reset/retry window. The official quota guide says free quotas reset around midnight Pacific: https://firebase.google.com/docs/firestore/quotas . Calculated next nominal reset is Wednesday25November10:00Africa/Cairo, after the08:00 target. This is a justified check window, not proof of the cause or a recovery promise.

Main owns10:05 coordination. Only after its fresh go-ahead: make one bounded read-only compatibility check of cardTemplates/profileAssets/liveControl/entitlements heads, stop on first429, no retry or owner writes. Check source-relevant schema/revisions or supported absence. No more document probing before then.

Before any separately authorized rollout, verify current remote main and hosting deployment state, compatible heads, unchanged rules/index requirements and free-only provider state. Existing user-channel publication evidence must be recovered and applied. Authored release text still requires separate text review. Deploy the exact validated source only after these gates, then verify actual live source/build and read-only routes; do not invent a successful deployment or claim broad dashboard completion.

## Other preserved work and remaining product scope

Private Android317 and integrated post317 source remain separate. Private317 is signed, package/signer/source matched, upgraded over305 and315 with retained marker, and offline navigation passed. It is explicitly not eligible for public promotion: radio playback and physical-device acceptance remain open. Post317 source-safety fixes are not in that APK.

The frozen21-row score remains69.05%. Full source coverage, broader original acceptance and Play eligibility/listing are still incomplete. These scoped fixes do not promote whole outcome rows. The Play preparation checklist is in PLAY_GOVERNMENT_INFORMATION_PREFLIGHT_2026-11-25.md. No full completion by08:00 is warranted.
