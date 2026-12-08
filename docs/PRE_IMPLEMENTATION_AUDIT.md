# Rafeeq V1.8.0 — Pre-Implementation Technical Audit (Phase 0)

**Audit Date:** 2026-11-18  
**Baseline Audited:** `Rafeeq V1.7.0 Global (Build 174)`  
**Repository Root:** `/tmp/rafeeq_v170`

---

## 1. Executive Summary
Rafeeq V1.7.0 is a functional Egyptian Super App built with **React 18 + Vite + Tailwind CSS + Capacitor 6 (`eg.rafeeq.app`) + Firebase (Auth, Firestore, FCM) + Vercel Serverless Functions (`/api/*`)**. Its internal data engines (29+ government service guides, 89+ Metro + 30 BRT + 13 LRT + 37 Monorail + 22 ENR Train routes, 604-page offline Madinah Mushaf + EveryAyah audio + Tafsir, and Jojo-inspired child Fever & Medicine timeline) are mature and verified by 152 automated unit/integration tests.

However, the Phase 0 audit identified **specific structural, security, documentation, and UX gaps** that must be stabilized in Phase 1 before rolling out V1.8.0 Location Intelligence, Automation Center, and Website/Dashboard UI upgrades.

---

## 2. Repository Inventory & Baseline Health
- **Frontend Modules:** `src/App.jsx` (1,340 lines — houses `Landing`, `Home`, `SuperApp`, `Support`, `Profile`), `src/Admin.jsx` (829 lines), 22 feature components in `src/components/`, 10 admin modules in `src/Admin*.jsx`, 11 datasets in `src/data/`, 27 utilities in `src/utils/`.
- **Backend APIs (`/api/`):** 11 Vercel serverless endpoints + 3 shared helpers (`_auth.js`, `_cors.js`, `_firebaseAdmin.js`).
- **Automated Tests (`npm test`):** **152 / 152 passing** across 26 test files in `tests/*.test.mjs`.
- **Lint (`npm run lint`):** Currently fails in offline VM (`eslint v6.4.0` global binary rejects `"es2022": true` in `.eslintrc.json`; GitHub Actions installs `eslint ^8.57.1` which supports `es2022`).
- **Build (`npm run build`):** Requires installed `node_modules` (unavailable in offline sandbox without `npm install`, runs cleanly in GitHub Actions CI).

---

## 3. Critical Findings & Bugs Identified

### 3.1 Collection Name Mismatch (`auditLog` vs `auditLogs`)
- `src/audit.js`, `src/AdminHealth.jsx`, and `firestore.rules` (line 96) read/write to `auditLog`.
- `src/Admin.jsx` (line 200) queries `col('auditLogs')` (plural), causing the V1.7.0 Admin Audit Logs viewer to silently fail with `permission-denied` and show an empty list.
- **Action (Phase 1):** Fix `src/Admin.jsx` to query `col('auditLog')`.

### 3.2 Avatar & Documentation Drift
- `src/utils/communityProfile.js` actually defines **44 avatars**: 30 free (`av_1`..`av_30`), 8 Pro (`av_pro_1`..`av_pro_8`), and 6 VIP (`av_vip_1`..`av_vip_6`), plus **12 themes** (7 free + 5 Pro).
- Legacy docs (`PROJECT_STATUS.md`, `V12.1_*`) and the V1.7.0 Brand Identity Guide still reference older counts (38 avatars or `V1.0.0`).
- **Action (Phase 1):** Reconcile counts in `PROJECT_STATUS.md`, `API_SOURCES.md`, and `CHANGELOG.md`.

### 3.3 Missing Location Provider Abstraction & Unified Places Schema
- `src/data/places.js` stores coordinates (`lat`, `lng`), `name`, `hours`, and optional `phone`, but lacks `id`, `category`, `governorate`, `address`, `website`, `source`, `sourceUrl`, `sourceType`, `verificationStatus`, `verifiedAt`, `lastUpdatedAt`, and `confidence`.
- `src/utils/location.js` only wraps Capacitor/Browser GPS (`getCurrentCoords`) with no provider abstraction for OpenStreetMap, Nominatim, Overpass, OSRM, or GTFS, and no request throttling/caching layer.
- **Action (Phase 1):** Introduce `src/utils/placesSchema.js` and `src/utils/locationProviders.js` with strict license compliance, caching, throttling, and offline-first fallback.

### 3.4 AI Cost & Prompt Injection Hardening (`api/ai.js`)
- `api/ai.js` already isolates Vault and Family data (`loadVerifiedServicesContext` reads `services` only) and enforces daily per-user and global quotas.
- **Gaps:** No prompt-injection sanitization/delimiter around user input, and no response caching for repeated identical service questions (leading to unnecessary Gemini token spend).
- **Action (Phase 1):** Add deterministic input sanitization, explicit data-only delimiters, and a Firestore/in-memory response cache in `api/ai.js`.

### 3.5 Account Deletion Completeness (`api/account.js`)
- `api/account.js` deletes user docs across 7 collections and cleans up `promo_`, `family_`, `transit_`, `comm_`, `post_` rate limits, but omits `ai_` daily rate-limit docs (`rateLimits/ai_${uid}_*`).
- **Action (Phase 1):** Include `ai_` rate-limit cleanup in `api/account.js`.

### 3.6 Monolithic `App.jsx` & Visual Shell Lag
- `src/App.jsx` (1,340 lines) bundles the public Marketing Website (`Landing`), Home Bento/Grid, and App Shell together. While internal engines are at ~95% maturity, the public website still uses static placeholder images and `Admin.jsx` renders flat vertical form stacks.
- **Action (Phase 2+):** Extract `Landing` into dedicated SEO-ready website views and upgrade `Home` and `Admin` to the unified Design System.
