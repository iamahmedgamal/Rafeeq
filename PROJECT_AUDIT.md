# PROJECT_AUDIT.md — Rafeeq V9.0 Baseline Audit (Phase Zero)

**Audit Date:** 2026-11-15  
**Baseline:** `rafeeq-super-app-v9_0.zip` (`version: 9.0.0`)  
**Scope:** Complete read-only inspection of architecture, dependencies, Firebase, APIs, routes, technical debt, and V10 readiness. No application code was modified during Phase Zero.

---

## 1. Framework, Dependencies & Build System

- **Frontend:** React `^18.3.1`, ReactDOM `^18.3.1`, Vite `^5.3.1`, `@vitejs/plugin-react` `^4.3.1`
- **Styling & Typography:** Tailwind CSS `^3.4.4`, PostCSS `^10.4.38`, Autoprefixer `^10.4.19`, `@fontsource/alexandria` `^5.3.0`, `lucide-react` `^0.383.0`
- **Backend / Cloud:** `firebase` `^11.0.2` (Auth, Firestore with `persistentLocalCache`, Messaging) + Vercel Serverless Functions (`api/*.js`, Node `node:crypto` + native `fetch`)
- **Mobile Packaging:** `@capacitor/core` `^6.2.3`, `@capacitor/android` `^6.2.3`, `@capacitor/cli` `^6.2.3`, `@capacitor/local-notifications` `^6.1.3`, configured via `capacitor.config.json` (`appId: eg.rafeeq.app`) and `.github/workflows/android-apk.yml`
- **Build & Routing Config:**
  - `vite.config.js`: Manual chunking for `firebase`, `chunkSizeWarningLimit: 900`
  - `vercel.json`: SPA rewrite `/((?!api/).*)` -> `/index.html`
  - `package.json`: `dev`, `build`, `preview`, `cap:sync` (no `test` or `lint` scripts currently defined)

---

## 2. Application & Admin Routes

- `/` (browser, non-standalone): `Landing` marketing/install page
- `/` (PWA `standalone` mode or `/?admin_preview=1` for verified staff): `SuperApp` shell with state-based tabs (`home`, `services`, `transit`, `family`, `worship`, `vault`, `schools`, `abroad`, `goals`, `emergency`, `suggest`, `profile`)
- `/#admin`: `Admin` console with role-based tabs (`home`, `services`, `radar`, `tickets`, `msgs`, `prices`, `health`, `staff`, `set`)

---

## 3. Firebase Configuration & Collections

- **Project ID:** `rafeeq-22196` (`src/firebase.js`)
- **Auth Providers:** Google Sign-In (`signInWithPopup`) + Anonymous Auth (`signInAnonymously`)
- **Firestore Collections in Use:**
  - `services`, `settings`, `tickets` (+ `thread` subcollection), `users`, `auditLog`, `priceLog`, `messages`, `fcmTokens`, `presence`, `familyRooms`, `events`, `admins`
- **Firebase Storage:** Not configured (`storage.rules` absent; Vault currently stores files locally in IndexedDB)

---

## 4. External APIs & Data Sources

| Integration | File(s) | Purpose | Notes / Limits |
| :--- | :--- | :--- | :--- |
| AlQuran Cloud API & CDN | `Worship.jsx`, `worship.js` | Page metadata + 5 online reciters | Public API; no offline audio caching |
| MushafDatabase SVG (jsDelivr) | `Worship.jsx` | 604 Madinah Mushaf page SVGs | `cdn.jsdelivr.net/gh/mushafdatabase/...@main/svg/XXX.svg`; **not cached by `sw.js`** |
| AlAdhan Prayer Times API | `Worship.jsx`, `Abroad.jsx` | Egypt (`method=5`) & abroad prayer times | Cached in `localStorage` |
| Open-Meteo | `freeApis.js`, `AdminHealth.jsx` | Cairo weather widget | 3h `localStorage` cache |
| ExchangeRate-API Open | `freeApis.js`, `AdminHealth.jsx` | EGP exchange rates (6 currencies) | 6h `localStorage` cache |
| Google News RSS | `api/radar.js` | 6 Egyptian service/transit/education RSS queries | Staff-only `/api/radar` |

---

## 5. Bugs, Technical Debt & Conflicts with V10

1. **Mushaf Offline & `"مش قادرين نحمّل صورة الصفحة دلوقتي"` Bug (`Worship.jsx` + `public/sw.js`):**
   - `public/sw.js` explicitly skips all cross-origin requests (`new URL(r.url).origin !== location.origin`). Therefore, Mushaf SVGs from `cdn.jsdelivr.net` are never cached offline.
   - `mushafSvgUrl` uses `@main` branch without a pinned commit/tag or Cache API / IndexedDB persistence, and `onError` does not fall back to cached `pageMeta` text or local asset cache.
2. **Child Prayer Tracking (`Worship.jsx` + `firestore.rules`):**
   - `Worship.jsx` includes `['kids', 'صلوات الأطفال']` and `familyRooms` sync. V10 Section 9 requires **completely removing** child prayer-tracking while preserving general prayer times (`prayers`) and `adhkar`.
3. **Closed Ticket Reopening (`firestore.rules` + `App.jsx`):**
   - `firestore.rules` currently allows a ticket owner to update `status` back to `'open'` even if `resource.data.status == 'closed'`. V10 Section 11 requires preventing reopening closed tickets while keeping history visible.
4. **Community Transit & Moderation Missing:**
   - `Transit.jsx` is static/read-only (`src/data/transit.js`). V10 Section 6 requires community route submissions (`غير مؤكد`), voting (1 vote/user/version), moderation statuses, edit history, and admin moderation.
5. **Family Pro & Vault Pro Entitlements Missing:**
   - `Family.jsx` and `Vault.jsx` are local-only with no multi-spouse invitation, role-based access, shared medication administration log, or backend-verified Pro/Promo code entitlement system (V10 Sections 9 & 10).
6. **Government Radar Scope:**
   - `api/radar.js` only fetches Google News RSS for 6 queries and does not track full structured diffs (previous vs. new, category, official vs. third-party, approval history, version archive) required by V10 Section 5.
7. **No Automated Test Suite:**
   - `package.json` has no unit/integration test runner; business logic (entitlements, promo redemption, voting, medication duplicate prevention) lacks automated tests.
