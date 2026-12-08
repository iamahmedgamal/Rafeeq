# Rafeeq V1.8.0 — Phased Implementation Plan

## Phase 0: Complete Technical Audit (Completed)
- Inspected all 1.7.0 frontend, backend, data, rules, and test files.
- Produced `PRE_IMPLEMENTATION_AUDIT.md`, `EXISTING_FEATURES_MATRIX.md`, `API_LICENSE_AUDIT.md`, `SECURITY_REVIEW.md`, and `IMPLEMENTATION_PLAN.md`.

## Phase 1: Stability & Foundation (Executing Now)
1. **Bug & Rules Consistency Fix:**
   - Fix `auditLog` query in `src/Admin.jsx` so the Audit Logs viewer reads live records.
   - Add `ai_` rate-limit cleanup in `api/account.js` during `delete_account`.
2. **Design System & UI Foundation:**
   - Extend `src/index.css` with centralized semantic tokens (`--c-success`, `--c-warning`, `--c-danger`, `--c-info`, spacing/radius scales).
   - Enhance `src/components/ui/StateViews.jsx` with reusable `OfflineBanner`, `FreshnessBadge`, `ActionButton`, and `SectionCard` primitives for consistent App & Admin rendering.
3. **Location Intelligence Foundation (`$0` / License-Safe):**
   - Create `src/utils/placesSchema.js`: Unified Places schema (`id`, `name`, `category`, `governorate`, `address`, `latitude`, `longitude`, `phone`, `website`, `openingHours`, `source`, `sourceUrl`, `sourceType`, `verificationStatus`, `verifiedAt`, `lastUpdatedAt`, `confidence`, `metadata`), duplicate detector, and freshness calculator.
   - Create `src/utils/locationProviders.js`: Pluggable provider abstraction (Local Verified Cache, Nominatim Reverse Geocode with 1 req/sec throttle & zero-autocomplete guard, Overpass POI discovery helper, OSRM route estimator with local Haversine fallback, and mandatory OSM attribution).
4. **AI Cost & Prompt-Injection Hardening:**
   - Harden `api/ai.js` with `sanitizeAiQuestion()` + strict data boundary delimiters + deterministic response cache (`aiResponseCache` in Firestore / memory) to minimize Gemini token consumption.
5. **Phase 1 Verification & Documentation:**
   - Add `tests/v1_8_0_phase1.test.mjs`, run `npm test`, and update `PROJECT_STATUS.md`, `CHANGELOG.md`, `TEST_REPORT.md`, `API_SOURCES.md`, and `IMPLEMENTATION_NOTES.md`.

---

## Proposed Next Phases (Awaiting Owner Approval After Phase 1)

### Phase 2: Location Intelligence UI + Automation Center + Radar Workflow
- **Files Affected:** `src/components/PlacesExplorer.jsx` (new), `src/components/MapPreview.jsx` (new, MapLibre GL JS optional lazy-loaded), `src/AdminRadar.jsx`, `api/radar.js`, `src/AdminAutomation.jsx` (new), `vercel.json`.
- **Existing Features Affected:** `Services` nearby locator, `Transit` nearest hub, `Schools` map filter, `AdminRadar` queue.
- **New Dependencies:** Optional `maplibre-gl` (BSD-3-Clause, lazy-loaded only when user opens interactive map).
- **API Costs & License Restrictions:** $0/month. MapLibre uses free vector styles or local SVG fallback; OSM attribution displayed; no bulk tile downloads.
- **Security Implications:** All Radar & Automation jobs require `requireStaff` or `CRON_SECRET`; staged changes follow `Detected → Needs Verification → Approved → Published` and never auto-publish.
- **Test Plan:** Unit tests for workflow state machine, duplicate detection, and cron auth; manual RTL/LTR & offline map fallback check.
- **Rollback Strategy:** Feature-flagged behind `settings/app.enableInteractiveMap`; disabling reverts seamlessly to list + Haversine view.

### Phase 3: Global Website, Executive Dashboard & Bento Super-App UI
- **Files Affected:** `src/App.jsx` (extract `Landing` to `src/components/GlobalLanding.jsx`), `src/Admin.jsx` (add `Ctrl+K` Command Palette & Live Mobile Preview), `src/components/LifeOrganizer.jsx` (new).
- **Existing Features Affected:** Public Landing Page, App Home screen, Admin Overview.
- **New Dependencies:** None (uses existing React, Tailwind, Lucide).
- **API Costs & License Restrictions:** $0/month (uses existing Open-Meteo & local data).
- **Security Implications:** Public SEO pages expose only public `services` / `schools` / `transit` metadata; zero private user/family/vault data.
- **Test Plan:** Responsive mobile/desktop checks, AR RTL / EN LTR parity, Lighthouse SEO & accessibility checks.
- **Rollback Strategy:** Keep legacy `Landing` route alias during rollout; revert `GlobalLanding` import if needed.
