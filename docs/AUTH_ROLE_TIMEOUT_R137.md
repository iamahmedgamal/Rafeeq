# Bounded staff source wait r137

Private A1/B1 continuation,23November2026. Fixed21score64.29%, no whole-row promotion or release. No role/permission/owner/cached-auth grant changed.

Diagnosed indefinite staff-role wait: useAuthRole correctly ignores cached snapshots, but had no bound when server snapshot/error never arrived. Added dependency-injected auth/role-source watcher with15second initial auth/first-server-role wait, fail-closed unavailable state, late/old-identity callback fencing, timer/listener cleanup and retry. Web AppPreview and Admin show distinct retriable source error instead of indefinite spinner or false unauthorized judgment. Known verified owner bypass unchanged, native app route unchanged. Cached role still never grants access.

819regular tests/85rules-workflow/lint/build pass. Tests cover cached-only→timeout, late cached/server callback rejected after timeout, fresh role/missing role/error distinction, identity switch, unverified account, cleanup and auth timeout/recovery. Actual built full app with deliberate Firestore hold: web preview shows bounded fail-closed error, release+retry reaches actual app; Admin same at320dark, retry reaches dashboard. Actual pixels inspected390light/320dark, clear copy/retry/site links and no overflow.

Original repeated full-navigation diagnostic rerun on latest built source: first3loads settle to home/products/home; loads4and5 hit explicit bounded source error around15seconds. Transport accumulation/root cause is NOT solved. We removed indefinite-loading behavior and supplied recovery, not a claim every repeated load now succeeds. Deliberate single-source-hold retry succeeds; retry under original transport saturation was not established. A1 staysPARTIAL.

No publication. Native306predatesr126-r137. Release prerequisites remain compatible AppContent schoolFlow/schoolGuide/placeDetails and catalog intercity server, coordinatedr133bound-transit server/admin, catalogImports(kindASC,atDESC)index deployment, corrected inherited notes and finalsource-matched signed binary under explicit authority.
