# Content editor candidate, 22 November 2026

Source v2.10.8/build300. Unpublished local continuation. Not a universal editor.

## Implemented coverage

- AppContent:56 existing request variants,20 embassy/consulate notes and12 visa-type notes. Existing target identities are fixed. Fees, embassy contacts and visa requirements are not edited by these note forms.
- SiteContent:7 website feature-copy groups, Arabic/English title and body, plus up to60 short train notes with review date and optional HTTPS source. These are not timetable or fare changes.
- Unknown targets, unsupported content kinds, malformed legacy rows and partially invalid publications stop editing instead of silently losing rows. A further33 existing vaccine records now support sourced descriptive name, administration-method and place fields. This does not edit ages, dose counts, optional/mandatory classification, verification flags, IDs or saved family ticks. All twelve optional schedule flags remain unverified.

## Consistent publication

Both editors use the existing authenticated `/api/account` `publish_settings` action. Total API entry files remains12. A shared server mechanism is pinned to separate AppContent and SiteContent policies. It validates the whole replacement value, enforces the exact Firestore update-time revision and atomically commits the public value, private immutable version and timestamped audit. The first save also retains a baseline. Restore creates a new version. Actor identity is not included in public content or the returned version list.

Client responses are validated for their operation before entering UI state. Malformed success is not success. A missing or malformed commit confirmation is uncertain, not proof that no write occurred. A stale retry cannot duplicate a committed version. Private raw history is not granted to the browser. Public reads remain unchanged.

## Actual interface proof

Both editors were exercised in isolated Chromium with loopback Auth/Firestore and synthetic settings-authorized staff. Checks include before/after review, cancel without mutation, failed save with retained draft and visible dialog error, genuine concurrent409 conflict, blocked stale confirmation, confirmed reload, history preview, restore as a new version, unavailable/malformed history and recovery. Controls are disabled while loading or saving to avoid a response overwriting a newly typed draft. Both editors have shared dirty-navigation and unload protection. Dashboard-tab and sign-out cancellation retain the draft. Back/Forward cancellation restores the accepted history entry in the correct direction without adding a replacement entry. Drawer Back only closes the drawer; accepted drawer navigation clears its history marker and scroll lock. A save in flight blocks navigation. These guarantees apply to these two editors, not every dashboard form.

Mobile390x844, short390x320 and wide1000x800 views were captured. The bounded review keeps Close and footer controls reachable. Customer services, embassy and visa screens show the synthetic sourced content. Actual website feature copy and customer train965 show the SiteContent save, exact source and date. Date direction is isolated to keep the train review date readable in RTL.

## Test results

-619 JavaScript tests passed.
-70 Firestore rules and actual-handler workflow tests passed.
-ESLint and production build passed.
-Production dependency audit reported0 vulnerabilities.
-Actual AppContent browser proof rerun after the shared-server extraction passed.
-Actual SiteContent browser proof passed. Synthetic data only, no production import.

The added SiteContent rule test covers owner, settings staff, ordinary user and anonymous direct create/update/delete denial, retained public reads and denied private history access. Atomic server workflow tests cover authorization, strict validation, baseline/audit/version, competing edits, legacy revision conflicts, commit failures, lost or malformed confirmations, restore and cross-kind isolation.

## Native candidate distinction

Private run45044142745 built signed v2.10.8/build300 from source0f1ae0ab21436ede94fb3c9cff0109bf3912cfa3. Package/certificate/version and embedded source were checked. An Android34 emulator install over299 retained one synthetic private file. Later isolated runs191/192 established cold launch and relaunch. Corrected bounded run194 now establishes actual Home, Services, Transit, Family, Worship, Bills and cold relaunch through page-identity checks and inspected pixels. No physical-device or complete feature-interaction claim.

That APK predates the SiteContent changes in this checkpoint. It is not a binary of this whole source archive. The next final artifact must be built from the final matched source and checked again.

## Production gate

Both editors remain closed in the production UI. No main merge, public release, hosting/rules deployment or public-manifest replacement was made for this continuation. A private staging source/build is not a publication.

Eventual activation must keep rules, server and editor compatible in one controlled release. Inspect existing production content first, preserve its exact revision, validate it without loss and arrange rollback. Old direct-writing editors require an explicit maintenance/transition plan. Do not deploy rules alone or restore direct writes as a workaround.

## Reproduction

Run `npm test`, `npm run lint`, `npm run build`, `npm run test:rules` and `npm audit --omit=dev --audit-level=high`.

For browser checks, first build with `VITE_FIREBASE_EMULATORS=1 npm run build -- --outDir /tmp/rafeeq-b2-dist`. In separate fresh disposable emulator sessions, run `node harness-local/site-content-proof.cjs` and `node harness-local/app-content-proof.cjs` under `firebase emulators:exec --only auth,firestore --project rafeeq-22196`. They seed synthetic accounts and refuse unrelated external requests. Do not run fixture scripts against production.

Wider structured data editing, the full dashboard audit, independent source coverage and physical-phone checks remain open. This bounded publication-path closure does not increase the frozen21-row status score.

## Later local continuation

The vaccine descriptive form was saved through the actual handler and observed in the customer family screen with source/date, existing tick history retained and the optional-dose warning still visible. This is structured descriptive editing, not a medical schedule verifier. The generic seasonal influenza name no longer assumes a quadrivalent formulation. Product-specific clinical limits are recorded in VACCINE_EVIDENCE_LIMITS_2026-11-22.json.

The Saudi guide separates Wafid USD10 standard and USD25 premium appointment alternatives from unknown clinic examination and visa totals. Forty original directory identities remain, two official rows were added and the Al-Safa address corrected. This does not reverify all old addresses. Additional qualified travel evidence has now been integrated within the source-specific limits recorded in TRAVEL_EVIDENCE_INTEGRATION_2026-11-22.json, including Saudi sponsor-stage context, Dubai medical-fitness context, Turkish Cairo contacts and Manama contact/address correction.

Native launch QA remains private staging-only and reuses the older signed APK. Corrected run45053130961 completed with all seven expected page identities, inspected final pixels, a live process on every capture, no collected fatal logcat exception, and pre/post IPv4+IPv6 isolation verification. APK and public-publication jobs were skipped. Run193's mislabeled Transit capture remains invalid historical evidence; its earlier accessibility timeout is not established as an app crash or freeze. No further run is scheduled. See NATIVE_BOUNDED_RESULT_194_2026-11-22.md for limits. No public release or final source-matched APK is claimed.

## Qualified source integration in r50

School fields are now individually attributed where supported. Ten school records moved out of service portals, five official NES records were added, and six true portals remain. Conflicting STEM coordinates are excluded rather than guessed; unrelated identity replacements were not applied. Unsupported old fee and hotline fields were removed. Exact map pins require verified coordinates. See SCHOOL_EVIDENCE_INTEGRATION_2026-11-22.json.

The rail interface now exposes451 dated quote observations across24 route-date queries for23/24November2026. They are not451 distinct trains, permanent schedules, current prices or availability. Exact date/route/train/class binding and overnight arrival dates are retained. Stop names appear only with matching captured departure dates. No2032 deletion or unconditional UPPER EGYPT station mapping was made. Historical rows remain separately labeled. See TRANSPORT_EVIDENCE_INTEGRATION_2026-11-22.json.

Actual narrow mobile components for schools, Manama, Dubai, Turkish contacts and dated rail observations were rendered and their pixels inspected. Phone/email/time fields in the Turkish contact section have explicit direction handling. Final r50 checks:613 regular tests,70 rules/handler tests, lint and production build passed. The r51 continuation has619 regular tests plus70 rules/handler tests, lint and production build passing. Its isolated actual-interface proof covers canceled sidebar navigation, sign-out, Back/Forward, unload-handler registration and mobile drawer history/scroll-lock behavior. Independent dashboard-operation QA is still partial and does not close the full dashboard outcome.
