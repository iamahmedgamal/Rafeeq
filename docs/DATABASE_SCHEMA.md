# DATABASE_SCHEMA.md — Rafeeq V10 Firestore Collections

- `services/{id}` — Public service definitions & verified fee/step overrides.
- `serviceVersions/{id}` — Archived snapshots created before publishing Radar changes.
- `radarChanges/{id}` — 12-category staged government changes (`pending`, `needs_verification`, `approved`, `rejected`) + `approvalHistory`.
- `subscriptions/{uid}` — Backend-managed Pro entitlements (`tier`, `packageName`, `status`, `startsAt`, `expiresAt`, `lastCode`).
- `promoCodes/{code}` — Admin-generated promo codes (`durationDays`, `maxUses`, `usedCount`, `active`, `paused`, `revoked`).
- `promoRedemptions/{code}_{uid}` — Atomic duplicate-redemption guard & audit trail.
- `families/{fid}` — Household records (`ownerUid`, `memberUids`, `members: { [uid]: { role, label } }`).
  - Subcollections: `medLogs/{lid}` (immutable medication administration logs), `audit/{aid}`.
- `familyInvites/{code}` — 24h expiring role-scoped invitations (`familyId`, `role`, `expiresAt`, `used`).
- `transitRoutes/{rid}` — Community transit routes (`status`, `version`, `confirmCount`, `reportCount`, `history`).
- `transitVotes/{routeId}_v{version}_{uid}` — One vote per authenticated user per route version.
- `transitReports/{repId}` — User route change/inaccuracy reports for Admin moderation.
- `tickets/{id}` (+ `thread/{mid}`) — Support tickets; closed tickets cannot be reopened.
- `admins/{email}`, `auditLog/{id}`, `priceLog/{id}`, `messages/{id}`, `fcmTokens/{uid}`, `presence/{uid}`, `events/{id}`, `users/{uid}`, `settings/{id}`.
