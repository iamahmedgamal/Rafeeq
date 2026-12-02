# Current source candidate — 2026-12-01

- Source version: 2.10.50; proposed build floor: 380. Not signed, published or device-tested. Verify every actual Play/Drive/GitHub code before release. The prior status below is historical evidence, not the current floor.
- See `RELEASE_2_10_49_AR.md` for changes, testing limits and Play submission checklist.

---

# Current status (generated 28/11/2026)

- Source: package.json 2.10.48. Play and Drive builds take the version from PLAY_VERSION_NAME / PLAY_VERSION_CODE at build time.
- Latest Play-flavour build handed out: code 349, version name 2.10.23, built from 86a9f18. Codes 347, 348 and 349 were delivered through Drive only and are not on Play. Older codes are described in `android-src/distributed-builds.json`.
- The next build code is 350. Every consumed code is recorded in `android-src/distributed-builds.json`.
- Git: main and staging/b7-delivery-20261127 move together. Pushes to main auto-deploy the web app and the API.
- PENDING with the next app build (2026-12-01 security merge f18ddf5): deploy the tightened Firestore rules (guest quota-write caps, settings allowlist, signed-in profile lists) together with that build and make the update mandatory. Old clients (Play build 376, GitHub APK) break guest ticket creation under the new rules, so rules must not go live before the build.
- Not device-tested: live radio on Android (diagnostic code added in 349), prayer widget exact countdown.
- Removed from the app: the Qibla card (no live compass proven on a device).
- Pro is bought only through Google Play Billing. No payment UI is shown to an active Pro user. Donation links (InstaPay, PayPal) are hidden in the Play flavour.
- The Play flavour ships without the family hub, medicines, vaccines and growth features.
- Older status text in other files (2.10.8 / build 300, 2.10.7 / build 299) is historical.

Regenerate this file when a build is handed out.
