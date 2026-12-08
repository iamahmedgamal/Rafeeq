# SECURITY.md — Rafeeq Security Controls & Firestore Invariants

## 1. Secrets & Credentials
- `FIREBASE_SERVICE_ACCOUNT` is stored exclusively in Vercel Environment Variables and consumed by `api/notify.js`.
- `api/_auth.js` verifies Firebase ID tokens server-side (`emailVerified == true`) and checks `admins/{email}` before executing privileged endpoints (`/api/notify`, `/api/radar`, `/api/health`).
- `FIREBASE_WEB_API_KEY` and `FIREBASE_PROJECT_ID` support environment variable overrides with project defaults.

## 2. Firestore Security Rules (`firestore.rules`)
- **Support Tickets (`/tickets/{id}` & `/thread/{mid}`):**
  - Users can read their own historical tickets regardless of status.
  - Users **cannot** reopen a `closed` ticket (`resource.data.status != 'closed'` enforced on both `tickets` update and `thread` create).
- **Presence (`/presence/{uid}`):** Restricted strictly to `['tab', 'ts']` with `tab.size() < 40`.
- **Audit Log (`/auditLog/{id}`):** Staff creates must satisfy `request.resource.data.by == email()` to prevent actor spoofing; reads are restricted to `owner` / `superadmin`.
- **Admins (`/admins/{id}`):** Only `owner` or `superadmin` (for `admin`/`moderator` roles) may modify staff records.
