# IMPLEMENTATION_PLAN.md — Rafeeq V10 Phased Execution Plan

**Baseline:** `rafeeq-v9_0` (No code modified in Phase Zero)  
**Strategy:** Incremental, testable phases. Each phase produces working files, test results, updated docs, and a complete ZIP.

---

## Phase 1 — Security Hardening, Brand Consistency & Support Ticket Fix
- Tighten `firestore.rules` (`tickets` cannot reopen when `closed`, `presence` key validation, `auditLog` `by == email()` check, prepare Pro & Community Transit rules).
- Fix `App.jsx` Support Tickets UI so closed tickets remain visible in history but cannot be reopened (user can start a new ticket).
- Audit & unify Alexandria typography, spacing, empty/loading/error states across App + Admin Dashboard.
- Add Vitest (or Node built-in `node:test`) unit tests for core utilities.

## Phase 2 — Quran & Full-Page Offline Mushaf Fix
- Diagnose and fix `cdn.jsdelivr.net` SVG loading failure & `public/sw.js` cross-origin caching gap.
- Implement controlled Mushaf page/Surah/Juz download & Cache API / IndexedDB storage with download progress, corrupted-asset recovery, bookmarking, and Juz navigation.
- Remove child prayer-tracking (`kids` tab & `familyRooms` sync) from `Worship.jsx` while keeping Prayer Times and Adhkar intact.

## Phase 3 — Pro Subscriptions, Promo Codes & Entitlements
- Build backend-validated `/api/promo` (redeem, validate, rate-limit, atomic transaction, audit log).
- Add Admin Promo Code & Subscription Manager (`AdminPromos.jsx`): single/bulk code generation, packages, duration, max redemptions, pause/revoke/extend, redemption history.
- Add User Subscription & Redemption UI showing tier, start/expiry dates, remaining days, and expiration alerts.
- Gate Family Pro and Vault behind verified entitlements (preserving existing local data safely).

## Phase 4 — Family Pro (Shared Household & Medication Safety)
- Build `families` + `familyInvites` (husband/wife/parent/caregiver roles, expiring invites, membership revocation).
- Upgrade `Family.jsx` with child profiles, prescriptions, medication schedules, exact administration logs (prescribed vs. actual dose, exact time, who administered), duplicate-administration guard, and shared parent timeline + notifications.

## Phase 5 — Community Transit & Public Data / Maps Expansion
- Add Community Transit routes (`transitRoutes`, `transitVotes`, `transitReports`) with immediate `"غير مؤكد"` status, 1-vote-per-user-per-version, rate limits, moderation statuses, and edit history.
- Add extensible dataset-import structure & provenance metadata (`source`, `license`, `coverage`, `lastUpdated`, `qualityStatus`) for schools, hospitals, universities, government offices, and transit stops using verified open sources only.

## Phase 6 — Comprehensive Government Change Radar & Admin Dashboard Completion
- Expand `/api/radar` & Admin Radar queue to track all 12 change categories (fees, docs, eligibility, steps, processing time, hours, appointments, URLs, availability, forms, new services, authorities), preserving version history and distinguishing official vs. third-party sources.
- Complete Admin Dashboard sections (Transit moderation, Family reports, Subscription/Promo management, External source health, Audit logs) + full documentation suite (`PROJECT_STATUS.md`, `CHANGELOG.md`, `SECURITY.md`, `API_SOURCES.md`, `DATABASE_SCHEMA.md`, `DEPLOYMENT.md`).
