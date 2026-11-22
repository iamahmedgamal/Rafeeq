# Currency source replacement, local r60

## Authority and limits

Ahmed approved exchangerate.dev's free indicative in-app route on22November2026 after the15minute provider delay/trading-week behavior and actual price-time display were explained. He forbids provider outreach. Keep12existing server entry functions, no paid plan, no Google parity or bank buy/sell-rate claim.

## Implementation

- Replaces the old direct daily-client currency URL. Existingapi/ip.js routes actionexchange_rates to a server helper, no13thentry.
- Free provider key remains server-only, not shipped or returned. App uses existing Firebase auth including anonymous users, no Pro gate.
- Fixed currencies only. No arbitrary upstream URL,base,export or feed query.
- One compare-and-set coordination document internalFx/rates, denied to all client roles by unchanged rules. Provider attempt reserved durably before the call. Failure/crash consumes the15minute slot. Monthly safety cap4500below5000, failed attempts count,429Retry-After extends wait. In-memory coalescing/cache does not own quota correctness.
- Validates full rate and source metadata. Each derived cross retains oldest contributing observation. Response-served time never substitutes for observation time.
-15minute client/cache cadence. Visible linked attribution Rates by Exchangerate.dev in both quote surfaces. Actual Cairo observation time,15minute provider delay and non-Google/nonbank caveat. Closed markets carry last observed quote with explicit warning, bounded96hours; open-market maximum48hours. Invalid/unavailable/expired data suppresses quote/calculation. Cache keyv3prevents old provider/rounded cache reuse.
- Pure/local,success/failure/concurrency tests and fixture UI proof. Provider account free5000quota verified, no card; one authorized keyed call returned required currencies andweekend/Fridayobservation metadata.

## Permission evidence

Current published terms explicitly permit Free commercial app display with visible linked credit; own-app mobile guide expressly documents secure backend proxy/cache. No separate data redistribution service authorized or built.

https://exchangerate.dev/terms
https://exchangerate.dev/pricing
https://exchangerate.dev/docs/api-reference
https://exchangerate.dev/learn/free-exchange-rate-api-key
https://exchangerate.dev/learn/flutter-currency-converter

## Verification and remaining release gates

672regular tests,lint,production build pass. Firestore emulator74tests pass including server-only coordination denial for unauthenticated,anonymous,Googlemember and staff clients. All actual fixture pixels inspected, narrow qualified/stale/expired/closed-market and Home quote. Fixtures are not current market rates or live backend proof.

Pending: securely save Vercel secret after destination approval; exact deployed backend/anonymous client live smoke; clean source snapshot verification; new exact-source matched signed Android upgrade/relaunch/critical-flow proof before promotion. r58proof predates this source change. No publication from this local document.

Preserve existing privacy/roles/entitlements/records/Firebase/signing/update identity and full remaining original scope. Accepted score unchanged.
