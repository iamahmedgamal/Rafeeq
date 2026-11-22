# Local content-editor candidate

Date: 22 November 2026. Source version2.10.8, build300. Unpublished.

## Scope

This is an implemented and tested local slice of dashboard content editing, not completion of editing every app dataset.

-56 existing request variants: name, documents, steps and notes. Fees are excluded.
-20 embassy/consulate targets: an extra sourced note only, not addresses, phone numbers or hours.
-12 visa-type targets: an extra sourced note only, not eligibility, fees or medical requirements.
-Unsupported content kinds and unknown target IDs are rejected. Family-vaccine editing is deliberately rejected until a working customer read path and appropriate validation exist.

The production UI still has its publication gate closed. Emulator builds permit synthetic testing. An environment switch is not a security boundary: the API independently verifies identity and the existing settings permission on every operation.

## Consistent publication

The existing `/api/account` action `publish_settings`, kind `appContent`, handles read, history, preview, save and restore. No API function was added. The total remains12.

A publication has an exact Firestore document-update-time precondition. It atomically writes the canonical public value, an immutable private version snapshot, and a timestamped private audit. The first publication also preserves a restorable baseline. A restore creates a new version, rather than changing its historical source. Actor email stays out of the public value and the history API response.

Strict validation rejects partially invalid documents instead of dropping invalid rows. It rejects unknown fields, inherited values, duplicate targets, credential-bearing source URLs, more than500 rows, URLs over2048 characters and canonical JSON over750KiB. Existing malformed data blocks editing for review.

A commit without a complete valid confirmation is uncertain, not a claim that nothing changed. A stale retry after a successful commit whose response was lost cannot duplicate the version or audit. History failures and malformed history responses are not treated as a confirmed empty history.

## Client and visual behavior

The editor requires a confirmed compatible server read before saving. One group is active at a time. Save, removal and restore have before/after review. Canceling review makes no write. Failed writes remain visible inside the dialog and retain the draft. A stale conflict disables confirmation until a fresh read. Changing group or target warns before abandoning an unsent draft. History failures preserve the last confirmed list, clearly marked as unavailable. Client responses are checked per operation before they enter UI state: head protocol/revision, unique bounded history metadata, preview version and content, and save/restore version acknowledgement. Malformed success does not unlock editing or render unknown history values. Unknown patch keys that collide with inherited object names are rejected.

The review is portaled and has bounded internal scrolling and a readable Close control. Actual local Chromium checks cover390x844 mobile,390x320 short view and1000x800 wide view. The customer services screen shows its restored sourced override. Both embassy and visa notes were saved through their real form and appeared in the actual customer travel screen with the exact source link and date. These are synthetic demonstrations, not changes to production information.

## Security and release boundaries

The only rules change in this slice adds `appContent` to the existing protected settings direct-write exclusion. No client receives raw private version-history access. Public reads are unchanged. No new role or entitlement was added.

Rules, backend and editor must be treated as one matched release. Before eventual activation:

1. Preserve and inspect the current production content and source revision. Confirm that existing rows and targets validate without loss.
2. Verify the complete matched candidate and its rollback. Confirm which currently served editor versions can still write directly. If an old editor can write, plan an explicit short editor-maintenance period rather than leaving an unsafe mixed-version path open.
3. Apply the narrow direct-write protection and deploy the compatible backend/editor in that controlled sequence. Do not deploy isolated rules and leave users with an unexplained broken editor.
4. Check the real API protocol, expected staff permission and negative permission cases without destructive production fixtures. Keep publication disabled until these checks pass.
5. Enable publication only as part of the agreed accumulated release, then verify the actual served version, not only a build log. Never reopen direct client writes as a quick workaround for a broken server path.

No step above has been executed on production in this checkpoint. No commit, push, workflow dispatch, rules deployment, hosting deployment or update-manifest replacement was made for this candidate. No signed APK for build300 exists yet. The signing and299-to-candidate upgrade checks remain required. A simulator does not replace physical-phone validation.

## Reproduce the checks

From the source root, with dependencies installed:

```sh
npm test
npm run lint
npm run build
npm run test:rules
npm audit --omit=dev --audit-level=high
```

Current results:589 JavaScript tests and60 rules/workflow tests pass; lint and production build pass; zero reported production-dependency vulnerabilities.

For isolated browser proof, use a disposable local environment with Chromium and Java. Build the emulator UI, then run the proof under loopback Auth and Firestore:

```sh
VITE_FIREBASE_EMULATORS=1 npm run build -- --outDir /tmp/rafeeq-b2-dist
node_modules/.bin/firebase emulators:exec --only auth,firestore --project rafeeq-22196 'node harness-local/app-content-proof.cjs'
```

The harness replaces Auth/OAuth/Firestore boundaries and refuses unrelated external requests. Its accounts, source links, service text and travel notes are synthetic. It writes screenshots under `/downloads` and local test logs under `/tmp`. Do not point the fixture scripts at production.

## Remaining work

All other app data groups remain outside this editor slice. The separate legacy site-content editor still needs its own review. Live activation, wider dashboard review, independent data verification and native/physical-device checks remain open. This slice does not increase the frozen21-row completion score.
