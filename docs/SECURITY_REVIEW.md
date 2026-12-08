# Rafeeq V1.8.0 — Security & Privacy Review (Phase 0)

## 1. Security Posture Summary
Rafeeq V1.7.0 already implements strong foundational controls:
- **Zero Secrets in Frontend:** `GEMINI_API_KEY`, `FIREBASE_SERVICE_ACCOUNT`, and `CRON_SECRET` are strictly server-side in Vercel env vars.
- **Local-First Encryption:** Personal Vault documents are encrypted locally on-device using Web Crypto (`AES-GCM` + PBKDF2 PIN + native BiometricAuth) and are never uploaded to Firestore or sent to Gemini.
- **Strict Firestore Rules:** Anonymous sessions are blocked from shared/community writes (`signedIn()` check), `subscriptions` and `pointsLedger` are server-authoritative (`allow write: if false`), and `families` enforces `isFamilyMember(fid)` isolation.
- **HTTP Security Headers (`vercel.json`):** HSTS (`max-age=63072000`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `frame-ancestors 'none'`, and strict `Permissions-Policy`.

## 2. Vulnerabilities & Hardening Targets Found in Phase 0

| Severity | Finding | Location | Phase 1 / 2 Remediation |
| :--- | :--- | :--- | :--- |
| **Medium** | `Admin.jsx` queries `auditLogs` while `firestore.rules` and `src/audit.js` use `auditLog`, leaving the Admin Audit Viewer blind (`permission-denied`). | `src/Admin.jsx:200` | Fix `Admin.jsx` to query `auditLog` and verify field parity. |
| **Medium** | `api/ai.js` passes user `question` directly into the prompt template without prompt-injection boundary/sanitization or response caching. | `api/ai.js:42` | Add `sanitizeAiInput()` (strips role/system override attempts), wrap user input in explicit XML-style data tags, and cache identical catalog answers. |
| **Low** | `api/account.js` omits `ai_` rate-limit documents (`rateLimits/ai_${uid}_*`) during `delete_account`. | `api/account.js:7` | Add `'ai_'` cleanup for user-scoped AI rate limit keys on account deletion. |
| **Low** | `npm audit` and `eslint` checks cannot run offline in the sandbox; `.eslintrc.json` uses `es2022` which requires ESLint 8+ (CI runs ESLint 8.57.1). | `.eslintrc.json` | Document CI vs offline VM lint behavior cleanly; keep `es2022` for CI compatibility. |
| **Info** | Planned OSM/Nominatim/OSRM integration risks violating public usage policies if called directly from UI components. | `src/utils/locationProviders.js` | Enforce provider abstraction with rate throttling, strict no-autocomplete guard for Nominatim, and offline-first fallback. |

## 3. Data Classification Boundary
- **Strictly Local (On-Device Only):** Encrypted Vault files (`rfq_vault_*`), local PIN hash, local Fever/Medicine history (unless user explicitly enables Pro Family Sync), Mushaf page cache.
- **Cloud-Stored (Firestore):** User profile/presence, Community posts/comments/votes, Support tickets, Pro Family household records (isolated by `memberUids`), Admin-curated catalogs (`services`, `schools`, `radarQueue`).
- **AI Transmission Boundary:** Only the sanitized user question + top 4 matching public `services` snippets ever reach Google Gemini (`api/ai.js`). Vault and Family data are never transmitted.
