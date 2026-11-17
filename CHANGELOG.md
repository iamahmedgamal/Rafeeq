# Changelog

## [1.6.1] - 2026-11-17 (Build 161)
### UI / UX & Brand
- Applied the Rafeeq brand palette consistently to the app shell and themes; corrected theme tokens to use valid RGB values so Tailwind opacity utilities remain functional.
- Refined the public landing page into a responsive full-width layout with a clearer hero, feature cards, spacing, navigation, and accessible focus states while preserving its existing settings, links, FAQ, and language/theme controls.
- Refined the Admin console with a branded dark navigation rail, clearer visual hierarchy, improved card surfaces, sticky desktop header, and responsive mobile behavior without changing tab permissions or data flows.
- Preserved existing avatar definitions, profile customization, Adhan scheduling/audio behavior, and Mushaf/offline cache.
### Reliability & Release
- Aligned package, lockfile, updater, and public version metadata to V1.6.1 / Build 161.
- Bumped only the app-shell service-worker cache to ensure new UI assets are fetched; kept the dedicated Mushaf offline cache intact.
- Added regression checks for theme tokens, landing/admin styling hooks, release metadata, and protected worship assets.

## [1.6.0] - 2026-11-17 (Build 160)
- Enforced English digits (0-9 & ar-EG-u-nu-latn) across the entire app.
- Fixed Worship.jsx crash (getFastingReminder argument order).
- Added unique Referral Code (RFQ...) card in Profile & onboarding, plus Community Admin indicator & public tag (مشرف المجتمع).
- Cleaned Profile glow, separated rank & points badges, added emojis across Profile and Transit tabs, removed stale counts from Landing & SubscriptionCard, and added 24-48h Pro activation + Refund policy in Privacy/Terms.

## [1.5.0] - 2026-11-17 (Build 150)
### Security & Stability
- Fixed React Rules-of-Hooks order in Vault.jsx.
- Added API CORS allowlist for Web, Vercel previews, and Capacitor origins.
- Updated Firestore Rules and added .env.example.
### Adhan & Notifications
- Kept selectable prayer alert channels and Android audio bundling workflow. The APK build attempts to fetch the configured Adhan recordings; if fetching fails, existing bundled local files remain as fallback.
### Points, Payments & Grounded AI
- Unified community points with pointsLedger, configurable communityPointsRules, zero Dislike deduction, and admin reasons.
- Added isTest payment flag and payment status workflow with audit trail.
- Hardened AI prompt construction, guest identity, quota reservation, and usage telemetry; hid floating AI button in Vault and Worship tabs.
### Visuals & Datasets
- Added OLED Pure Black dark mode, Pro frames, expanded datasets, intercity data, robots.txt and sitemap.xml.
