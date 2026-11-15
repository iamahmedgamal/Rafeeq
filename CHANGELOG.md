# CHANGELOG.md — Rafeeq V10

## V10.0 — Complete Release (2026-11-15)
- **Phase 1 (Security & Support):** Blocked reopening closed tickets in `firestore.rules` & `App.jsx`; restricted `presence` & `auditLog`; added `StateViews.jsx` and `tests/phase1.test.mjs`.
- **Phase 2 (Offline Mushaf & Worship):** Fixed cross-origin SVG caching in `public/sw.js` and `src/utils/mushafCache.js` with Cache Storage, Juz navigation, bookmarks, and controlled range download; removed child prayer-tracking (`kids` / `familyRooms`) from `Worship.jsx`.
- **Phase 3 (Pro & Promo Codes):** Added `api/promo.js` (atomic Firestore transactions, rate-limit, admin bulk/single generation), `src/utils/pro.js`, `SubscriptionCard.jsx`, `ProGate.jsx`, and `AdminPromos.jsx`.
- **Phase 4 (Family Pro):** Added `FamilyHousehold.jsx` & `src/utils/familySafety.js` supporting family creation, 24h role-scoped invites, member revocation, medication administration logs, and duplicate-dose warnings.
- **Phase 5 (Community Transit & Datasets):** Added `CommunityTransit.jsx`, `AdminTransit.jsx`, `transitModeration.js`, and `src/data/datasets.js` with `"غير مؤكد"` default status, 1-vote-per-user-per-version, reporting, and Egypt coordinate validation.
- **Phase 6 (12-Category Radar & Docs):** Added `AdminRadar.jsx`, `radarSchema.js`, upgraded `api/radar.js`, and added `API_SOURCES.md`, `DATABASE_SCHEMA.md`, `DEPLOYMENT.md`, and `tests/v10.test.mjs`.

## V10.4 (2026-11-15)
- Added standalone `public/privacy.html` (`/privacy` route) for Google Play Console compliance.
- Added `MARKETING_AND_STORE_KIT.md` (Play Store listing + 5 Reels/Flow scripts + 8 social posts).
- Expanded `places.js` & `schools.js` to cover Shibin El Kom, Damanhour, Banha, Beni Suef, Qena, Fayoum, Suez, Sadat City, and Port Said.
