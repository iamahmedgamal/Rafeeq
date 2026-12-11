// The one build difference that is left, and it is not about features: where the build came from decides whether it
// may install an APK. Google Play forbids an app it distributes from updating itself outside the store, so the store
// build carries no installer, no REQUEST_INSTALL_PACKAGES and no in-app update check; the APK the site hands out
// keeps all three, because that is the only way to ship a fix before the store listing exists.
//
// Set by the build, never at runtime: VITE_STORE_BUILD=1 for the AAB, unset for the site APK. The health strip is
// not this flag - the health features are removed from both builds.
export const STORE_BUILD = import.meta.env?.VITE_STORE_BUILD === '1'
