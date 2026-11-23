# Billing settings review, r143

23November2026,18:49Africa/Cairo. Private local work only, no billing/account/settings change on production.

## Accepted score reconciliation
Parent explicitly adjudicated B1 NOT-DONE to PARTIAL at18:42:57. Fixed denominator21,8DONE-LOCAL+12PARTIAL+1NOT-DONE,14/21=66.67%. This recognizes accumulated substantive partial B1 work, not a newly completed row, denominator change, B1 completion or achievement of the user's above70% target. All historical scores/documents remain historical.

## Change
AdminPromos pricing previously wrote all amount and payment destination fields directly, permitting a concurrent payment-account edit to be overwritten. The form now captures the complete reviewed payload and its original source record. A server transaction compares the complete current record, fails closed on any concurrent change and writes settings plus admin audit together. Review shows exact amounts, currencies, destination handles/URLs, email list, instructions and display flags before/after. Cancel/conflict retain draft. Dirty navigation/refresh protection and busy/modal form locks added. Unrelated promo generation/status refreshes no longer replace the pricing draft.

No new API, role, entitlements, payment method, pricing value, recipient, signing/package/Firebase identity or rule change. This is an administrative editor, not a payment execution or authority grant.

## Proof
830regular tests,85rules tests, lint and production build pass. Two new regular tests cover source/review/atomic-write and lifecycle structure. Actual built app with Auth/Firestore emulators exercised review/cancel, dirty refresh cancellation, captured save, then a concurrent destination-only update blocking an amount save. Reload confirmed111 remained, attempted112 did not commit, and concurrent@example.test remained. These are isolated synthetic values, not production changes. Screenshot390light review and320dark conflict inspected directly, no horizontal overflow; controls accessible and scrollable review content. Boolean flags translated into Arabic yes/no. UI proof script: harness-local/pricing-r143-proof.cjs.

## Bounds
Only billing settings branch exercised here. Promo generation, extension, revoke and all payment-review states are not declared complete. Review may show inherited defaults as absent when no remote record exists. No physical Android proof. B1 remains PARTIAL. Accepted score66.67 unchanged by r143.

## Release prerequisites retained
No publication permission. Requires compatible server AppContent schoolFlow/schoolGuide/placeDetails and intercity catalog; r133 transit binding server/client old-tab compatibility decision; r132 catalogImports(kind ASC,at DESC) index deployment; corrected release notes; source-matched signed native build/signer/hash/version and305upgrade/native smoke including repeated Products. A1 transport stall/occasional SDK assertion root cause remains open; native recurrence blocks release. Hardware audio/push/camera/widget not established.
