# Promo creation and extension review, r144

Private local continuation,23November2026,18:54Africa/Cairo. Accepted fixed21 remains66.67%,8done/12partial/1notdone. No row promotion. B1 reconciliation already recorded r143, not new completion.

## Fix
Promo creation and subscription extension previously submitted directly without captured review and without a single-flight guard. They now review exact generated/custom codes, package, duration, usage count and expiry or exact UID/additional days. Captured payload is the submitted payload. Cancel retains fields. Controls lock while review/request is active; busy navigation blocked. Errors stop resubmission within the same review and warn to check existing result after lost connection before repeating. No new automatic retries. Validation rejects out-of-range/fractional durations, duplicate/invalid codes and invalid UIDs rather than silently coercing to30days.

Promo creation audit now commits atomically with the codes rather than ignoring an independent audit failure. No new API entrypoint, role/permission, price, entitlement policy, signing/package/Firebase/update identity or rule change. This changes the safety of existing authorized staff operations, not who can grant them. No production codes/subscriptions/users were touched.

## Proof
833regular tests/85rules, lint and production build pass. Actual built dashboard with isolated Auth/Firestore and actual api/promo.js handlers: review exact customcode, cancel no action and retained field; create one code; repeated duplicate attempt failed without a second creation audit; exact target extension review/cancel and actual seven-day extension. Readback verified active Pro target, duration exactly7days, exactly one creation audit with createdCount1.390light creation/320dark target review pixels inspected, no horizontal overflow. Existing source guards retained. Three new tests cover validation/capture and atomic audit structure. Local QA server adds actual promo route with all non-local outgoing services refused.

## Remaining
Full generated50code CSV, revoke/reactivate, every payment/grace/refund state, extension concurrent update UI and post-submit transport ambiguity are not all browser-forced. Server extension retains current update-time precondition. Lost response is not proof of no action; UI warns to verify before repeating. UI does not resolve a typed UID to a named profile; review explicitly requires matching UID from that profile. No physical native proof.

## Release gates
No publication permission. Compatible AppContent schoolFlow/schoolGuide/placeDetails and catalog intercity server required. r133 transit server/client old-tab compatibility decision, r132 catalogImports(kind ASC,at DESC) index deployment, corrected release notes, source-matched signed native build/signer/hash/version/305upgrade and repeatedProducts smoke still required. A1 transport stall/SDK assertion root cause and physical audio/push/camera/widget remain open. Server audit change is part of source candidate, not deployed. Published305 unchanged.
