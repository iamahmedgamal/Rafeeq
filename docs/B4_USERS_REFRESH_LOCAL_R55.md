# Users shared-refresh follow-up, r55

Local source-only work after r54. B4 remains PARTIAL; the accepted54.76% is unchanged.

## Narrow change

The loaded Users header previously exposed export but no direct refresh action. It now exposes the existing guarded shared refresh action alongside export. It uses the same parent loader and explicit reconnect path as the unavailable-state retry. No account, role, entitlement, server, API, rules or production record changes were made.

## Actual application proof

An isolated auth/Firestore run used two synthetic users: a current Google account with a matching Pro profile, and an anonymous account last seen50 days earlier. The actual dashboard route, parent loader and Users page were exercised together.

- Provider filtering selected the anonymous account.
- Arabic-normalized name search matched the Google account.
- Dormant filtering selected the older anonymous account.
- Pro filtering selected the matching profile.
- While that Pro filter remained selected, a direct refresh held the reads pending. The previous table and filter controls disappeared, the loading state appeared and repeated refresh was disabled.
- A forced read failure showed unavailable, not an empty table or zero.
- Retrying on that same mounted page recovered the original Pro-filtered row without a page reload.
- Desktop recovery, failure and390px mobile pixels were inspected. The mobile layout retains readable cards and wrapped controls.

The first harness attempt targeted the navigation search rather than the Users search. Its selector was narrowed to the Users search's accessible label, then the full sequence passed. No app behavior was changed to compensate for that harness error.

## Checks and limits

646 regular tests pass with no failures/skips; lint, production build and isolated target build pass. The existing chunk-size advisory remains. A new regression guards refresh availability after successful loading and its shared-loader wiring.

The local emulators, server and browser shut down cleanly. No new native run or deployment occurred. r54's separate realtime-listener and Release share-geometry evidence is inherited, not replayed.

This is not an all-Users acceptance claim: CSV download, sorting/pagination, profile-source failure during Pro filtering, user360 actions and production data were not newly exercised. Wider B1, data/source, final signed-APK, physical-device and random-freeze work remains.
