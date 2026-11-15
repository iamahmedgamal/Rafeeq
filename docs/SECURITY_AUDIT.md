# SECURITY_AUDIT.md — Rafeeq V9.0 Security & Privacy Audit (Phase Zero)

**Baseline:** `rafeeq-super-app-v9_0.zip`  
**Scope:** Authentication, Authorization, Firestore Rules, Storage, Serverless APIs, Client Secrets, and V10 Threat Model.

---

## 1. Current Security Strengths (Preserve)
- **Admin Auth Verification (`api/_auth.js`):** Verifies Firebase ID Token via Identity Toolkit (`emailVerified == true`) and checks `admins/{email}` permissions in Firestore before executing `/api/notify`, `/api/radar`, or `/api/health`.
- **Service Account Isolation:** `FIREBASE_SERVICE_ACCOUNT` is read strictly from `process.env` on Vercel Serverless (`api/notify.js`), never bundled in `src/`.
- **Admin Audit Log (`src/audit.js`):** Sensitive admin actions log to `auditLog` (readable only by `owner` / `superadmin`).
- **Firestore Least-Privilege on Core Collections:** `admins`, `auditLog`, `priceLog`, `presence`, and `events` enforce authentication and role checks.

---

## 2. Identified Weaknesses & V10 Gaps

| Severity | Finding | Location | Required V10 Remediation |
| :--- | :--- | :--- | :--- |
| **High** | Closed tickets can be reopened by user (`status == 'open'` allowed in update rule without checking `resource.data.status != 'closed'`) | `firestore.rules` (lines 19–22) | Add `&& resource.data.status != 'closed'` in `tickets` update rule and enforce in UI |
| **High** | No server-side entitlement or promo code validation; client flags alone would be insecure for Family/Vault Pro | Missing | Add Firestore `subscriptions/{uid}`, `promoCodes/{code}`, `promoRedemptions` + trusted Vercel `/api/promo` transaction |
| **High** | `familyRooms` uses a 6-char code with no membership list or role-based isolation | `firestore.rules` (lines 45–48), `Worship.jsx` | Remove `familyRooms` child prayer sync; replace with `families/{familyId}` + `familyInvites` + strict member UID & role rules |
| **Medium** | `presence/{uid}` allows arbitrary fields on write (`allow write: if authed() && request.auth.uid == uid;`) | `firestore.rules` (line 42) | Restrict `keys().hasOnly(['tab','ts'])` and string length |
| **Medium** | No Firebase Storage rules (`storage.rules`) in repo | Root | Add `storage.rules` if cloud storage is used, or keep Vault files local/encrypted |
| **Medium** | No rate limiting on `/api/ip`, `/api/radar`, or future `/api/promo` & transit submissions | `api/*.js`, `firestore.rules` | Add per-UID/IP cooldowns & Firestore timestamp-based rate checks |
| **Low** | Firebase Web API key duplicated as literal in `api/_auth.js` (note: Firebase Web API keys are public identifiers, not server secrets, but env var fallback is cleaner) | `api/_auth.js` | Support `process.env.FIREBASE_WEB_API_KEY` with fallback |
| **Info** | `auditLog` allows any `isStaff()` to create arbitrary entries without `by == email()` enforcement | `firestore.rules` (line 32) | Enforce `request.resource.data.by == email()` on `auditLog` create |
