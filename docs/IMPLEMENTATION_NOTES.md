# Rafeeq V1.8.0 Phase 1 — Implementation Notes

- **Audit Log Collection Parity:** Fixed `src/Admin.jsx` querying `auditLogs` instead of `auditLog` (matching `src/audit.js`, `src/AdminHealth.jsx`, and `firestore.rules`).
- **Location Foundation (`src/utils/placesSchema.js`, `src/utils/locationProviders.js`):** Added 18-field Places normalizer, Arabic + Haversine duplicate detector, freshness indicator (`fresh`, `aging`, `stale`, `unverified`), and license-safe Location Provider Abstraction with caching, throttling, and offline-first Haversine fallback.
- **AI Hardening (`api/ai.js`) & Account Cleanup (`api/account.js`):** Added `sanitizeAiQuestion()` prompt-injection filtering, `<user_question>` prompt delimiters, 6-hour in-memory deterministic response caching (`cacheHit` telemetry), and `ai_` rate-limit cleanup during account deletion.
- **Design System Foundation (`src/index.css`, `src/components/ui/StateViews.jsx`):** Added centralized semantic tokens (`--c-success`, `--c-warning`, `--c-danger`, `--c-info`, `--r-card`, `--r-pill`) and reusable `OfflineBanner`, `FreshnessBadge`, and `SectionCard` components.
