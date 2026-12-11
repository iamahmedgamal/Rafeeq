# How an installed build learns that an update exists

> **2026-12-11: the in-app update path is retired.** The app no longer fetches this manifest and no longer installs
> an APK: Google Play forbids an app it distributes from updating itself outside the store, and the site build is
> the same code. `downloadAndInstallApk`, `checkForAppUpdate` and the `ApkInstaller` plugin are deleted, and
> `REQUEST_INSTALL_PACKAGES` is no longer added to the manifest. The manifest below still exists and still matters:
> the install page and the dashboard read it. Updates arrive through the store.

Three files carry a version number, and they are not the same fact. Getting them confused
is how a release line goes wrong without anyone noticing.

1. **The release manifest** — `android-release.json`, published beside the APK in
   `iamahmedgamal/Rafeeq-eg` and served to the app at `/api/account?action=android_release`.
   This is what an installed build actually reads. It carries `version`, `build`, `apkUrl`,
   `apkSha256`, `signer` and `commitSha`.
2. **`public/version.json`** — the web build's claim of the newest release. It is baked into
   the bundle at build time (`VITE_RAFEEQ_WEB_BUILD`), it is the line the site and the
   dashboard's release row show, and it is the *fallback* current build when Capacitor
   `App.getInfo()` is unavailable. `scripts/check-release-version.mjs` compares it with the
   manifest.
3. **The next APK's `versionCode`** in the Android project — the number the next build needs
   in order to install over what is on phones. It never appears in `version.json`.

## The chain, in order

`checkForAppUpdate()` in `src/utils/updater.js` fetches the api endpoint, requires
`packageName === 'eg.rafeeq.app'`, a semver `version`, an integer `build`, a 64-hex
`apkSha256`, and `apkUrl` equal to the pinned
`https://github.com/iamahmedgamal/Rafeeq-eg/releases/download/v<version>/rafeeq.apk`. Only
then does it compare `data.build` against the installed build and return the manifest.
`downloadAndInstallApk()` passes `apkUrl`, `build` and `sha256` to the `ApkInstaller`
plugin, which is registered only in the direct-APK build; the Play AAB is built with
`VITE_PLAY_BUILD=1` and the installer is stripped from it.

Play builds return `null` from `checkForAppUpdate()` before any request is made. The store
owns updates there, and that is deliberate.

## The failure that is silent

A `version.json` **higher** than the released build makes the fallback current build say the
user is already on a build that does not exist. The update prompt then never appears, while
the site and the dashboard's release row both claim the newer number. Nothing errors, nothing
logs, and the person who notices is a user who cannot update.

That is why the number in `version.json` is the *released* build and never the next
`versionCode`. A stale line is merely wrong; a phantom update is wrong and actionable.

## What shipped builds do

- 2.10.53 (build 388, commit `13f6ee48`) contains this updater and reads the api endpoint.
  It can download and install an APK. It also still contains the dead OTA branch
  (`CapacitorUpdater`), which is dormant because the plugin is not a dependency and the
  manifest carries no `bundleUrl`.
- The Play variant of the same version checks nothing; Play updates it.
