# EXISTING_FEATURES.md — Rafeeq V9.0 Feature Inventory (Phase Zero)

**Baseline:** `rafeeq-super-app-v9_0.zip`  
**Legend:** `Implemented` (works end-to-end) · `Partial` (needs V10 expansion/fix) · `Missing` (new in V10)

| Domain | Feature | Status in V9.0 | Source File(s) | V10 Action |
| :--- | :--- | :--- | :--- | :--- |
| **Core & Brand** | Deep Teal (`#123F46`) + Alexandria font + Light/Dark RTL | Implemented | `index.html`, `tailwind.config.js`, `src/index.css` | Preserve & refine consistency |
| **Home Hub** | Drag-and-drop cards, Global Search, Weather pill, LifeTimeline | Implemented | `src/App.jsx`, `src/components/LifeTimeline.jsx` | Preserve; connect Pro/Timeline updates |
| **Goals** | Personal goals & achievement milestones (`localStorage`) | Implemented | `src/components/Goals.jsx` | Preserve as visual quality reference |
| **Gov Services** | 18 services, `variants.js` flows, `مشاويري` basket, GPS offices | Implemented | `src/App.jsx`, `services.js`, `variants.js`, `places.js` | Add version history & full Radar |
| **Gov Radar** | Staff-only `/api/radar` fetching 6 Google News RSS topics | Partial | `api/radar.js`, `src/Admin.jsx` | Expand to structured 12-category diff + approval queue |
| **Transit** | Metro/Monorail/LRT/Trains static route calculator + visual map | Implemented | `src/components/Transit.jsx`, `src/data/transit.js` | Preserve + add Community Transit & moderation |
| **Worship & Mushaf** | 604-page Mushaf SVGs, 5 online reciters, Adhkar, Prayer times | Partial | `src/components/Worship.jsx`, `src/data/worship.js` | Fix offline caching/SVG error, add controlled download & Juz/Bookmarks |
| **Child Prayer Sync** | `kids` tab in Worship + `familyRooms` Firestore sync | Implemented | `src/components/Worship.jsx`, `firestore.rules` | **Remove** per V10 Section 9 |
| **Family & Health** | Local child profiles, MOH/VACSERA vaccines, meds, growth, QA | Partial | `src/components/Family.jsx`, `src/utils/reminders.js` | Upgrade to Family Pro (invites, roles, shared med logs, duplicate guard) |
| **Vault** | Local IndexedDB document storage + PIN/WebAuthn lock | Partial | `src/components/Vault.jsx` | Gate under Pro entitlement; preserve local privacy |
| **Schools** | Interactive wizard ("عايز تعمل إيه؟") + portals + GPS schools | Implemented | `src/components/Schools.jsx`, `src/data/schools.js` | Preserve + expand dataset provenance |
| **Abroad** | 4 consular checklists + 10 embassies + AlAdhan + FX rates | Implemented | `src/components/Abroad.jsx`, `src/data/abroad.js` | Preserve |
| **Emergency** | 12 verified Egyptian emergency numbers with descriptions | Implemented | `src/data/services.js`, `src/App.jsx` | Preserve |
| **Support Tickets** | User ticket creation + real-time thread + AdminDesk | Partial | `src/App.jsx`, `src/AdminDesk.jsx`, `firestore.rules` | Block reopening closed tickets; keep history |
| **Admin Dashboard** | Overview, Services, Radar, Tickets, Audience, Prices, Health, Staff, Settings | Partial | `src/Admin*.jsx`, `src/audit.js` | Add Transit Moderation, Promo/Subs, Family Reports, full Radar queue |
| **Pro & Promos** | Subscription tiers, backend promo code validation, redemption | Missing | — | Build in V10 (Section 10) |
| **Notifications** | Capacitor LocalNotifications + FCM Push (`api/notify.js`) | Partial | `src/utils/reminders.js`, `api/notify.js` | Connect Family Pro events, Radar, Transit, Subscription alerts |
