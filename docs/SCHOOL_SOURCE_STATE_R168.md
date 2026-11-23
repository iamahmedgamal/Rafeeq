# School directory source truth and integrated metadata, r168

24 November 2026. Local source continuation after immutable verified private310/c1472e3. No new CI run, main push, publication, production reads/writes, policy/data expansion or score promotion.

## Source-state workflow

School bulk and managed-directory reads now use explicit server reads and a12second bounded wait. Source failure retains the prior in-memory/cache/built-in records with a visible incomplete-update notice, not an empty/current claim. Underlying SDK transport is not cancelled, but a late settlement cannot update the bounded result. Reentry/unmount invalidates older effect results. Explicit retry reloads both sources and locks while pending; no background retry loop.

Successful bulk absence or an explicit empty list clears an old bulk cache. Malformed bulk/cache structures are rejected instead of treated as a current source. Managed success replaces old rows even when empty. One401st-record probe detects the existing400-record bound; the UI states that search/distance sorting covers loaded records only and warns when more managed records exist. This is not unlimited pagination or comprehensive directory coverage.

The directory always states that a successful fetch is not a new official verification of every school or fee. Existing field-scoped evidence and manual-entry warnings remain. No school data or evidence was invented.

## Future integrated candidate preparation

The planner reserves311, above immutable310, while public/version.json remains305. Eventual release notes describe integrated changes and remaining physical/data limits without saying that a later public release is still private. This does not assert publication today. An exact310-to311 marker-retention gate pins run45281843427 and APK hash11b67ecc9e7d436e30d41539778901880f509180a6218a5e8594368cf000fa6d, alongside existing public-baseline/native/source/signing guards. No CI permission assumed, gate not executed.

## Verification

883regular tests, lint and production build pass, existing large-chunk warning remains. Focused source-state and exact310upgrade-gate tests9/9pass.12API files preserved. No rules changed.

Actual Schools component with independent synthetic service boundary: failed source retains cached row and failure notice; no retry without action; explicit retry gets401managed fixtures, shows400cap and clears old emptybulk cache; held source timesout and late result ignored; successful empty retry removes old managed rows/cap. Calls4bulk/4managed for four deliberate loads. Unit tests cover12second helper semantics with shortened timer, malformed/empty/absent cache/source. UI harness shortens timeout to120ms, no actualFirestore/production/source-outage behavior claimed.320px lightfailure and darkcap pixels inspected, text readable/no horizontal overflow. No physical device or APK proof for r168.

Frozen original21score remains66.67%,8DONE-LOCAL/12PARTIAL/1NOT-DONE. A1/A9/B2 broad scope remains partial. Physical source-matched candidate work and post-quota-reset compatibility checks remain open.
