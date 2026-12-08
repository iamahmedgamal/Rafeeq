Vendored copy of @capgo/native-purchases 6.0.42 (MPL-2.0, see LICENSE), the last release for Capacitor 6.
Changes, only to move the bundled Play Billing Library from 6.2.1 to 8.3.0 (Google Play requires >= 8.0.0):
- android/build.gradle: billing_version 8.3.0
- NativePurchasesPlugin.java: enablePendingPurchases(PendingPurchasesParams), and the ProductDetailsResponseListener
  callback now receives QueryProductDetailsResult (PBL 8 API). JS API is unchanged.
