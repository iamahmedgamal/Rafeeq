# Current status (generated 28/11/2026)

- Source: package.json 2.10.48. Play and Drive builds take the version from PLAY_VERSION_NAME / PLAY_VERSION_CODE at build time.
- Latest Play-flavour build handed out: code 349, version name 2.10.23, built from 86a9f18. Codes 347, 348 and 349 were delivered through Drive only and are not on Play. Older codes are described in `android-src/distributed-builds.json`.
- The next build code is 350. Every consumed code is recorded in `android-src/distributed-builds.json`.
- Git: main and staging/b7-delivery-20261127 move together. Pushes to main auto-deploy the web app and the API.
- Not device-tested: live radio on Android (diagnostic code added in 349), prayer widget exact countdown.
- Removed from the app: the Qibla card (no live compass proven on a device).
- Pro is bought only through Google Play Billing. No payment UI is shown to an active Pro user. Donation links (InstaPay, PayPal) are hidden in the Play flavour.
- The Play flavour ships without the family hub, medicines, vaccines and growth features.
- Older status text in other files (2.10.8 / build 300, 2.10.7 / build 299) is historical.

Regenerate this file when a build is handed out.
