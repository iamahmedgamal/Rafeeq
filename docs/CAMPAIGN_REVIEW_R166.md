# Campaign captured review and atomic inbox audit, r166

24 November 2026. Private B1 operation closure within existing messaging permissions, not permission to send a real campaign.

## Repair

Campaign confirmation previously showed only audience count while the title/body/route/time were absent and editable controls remained active. Inbox and audit were separate writes. A later error could be described as no saved message even after the inbox write succeeded.

- Review now displays the captured title, full body, all/group scope, exact group UID list in expandable details, kind/category, target tab, immediate/scheduled time with local timezone, Push versus inbox-only behavior and a stable operation ID.
- Controls lock during review and request. Captured values are the submitted values. Cancel keeps the form without a write. Busy navigation blocks; unsent drafts prompt before leaving.
- Message and matching audit entry commit together in one Firestore batch under a captured operation ID. Current create-only rules make repeating that same ID fail without a second inbox message. Account identity is checked before commit and before each subsequent Push batch; late post-account-change results are not presented.
- Push remains a separate best-effort side effect after inbox save. Partial/failed Push does not become a false claim that the inbox message was not saved. A lost commit response is explicitly unconfirmed, with operation ID for history inspection, and the same review cannot be resubmitted. No automatic retry or delete/recall is added.
- Scheduled confirmation preserves the existing inbox-only model and refuses a captured schedule whose time has passed. This does not add a scheduled mobile Push service.

## Verification

879 regular tests, lint, production build and88 Firestore rule tests pass. Existing bundle-size warning remains. Rules unchanged. New real-emulator rule test verifies atomic inbox+audit save, duplicate rejection, ordinary-user rejection and denial of a mismatched audit author with no inbox side effect.

Actual AdminAudience component with synthetic API/Firestore boundaries: full captured body appears in review, fields lock, cancel creates no writes, one send creates exactly two batch writes, failed Push is reported separately from saved inbox, and a simulated commit failure displays uncertainty with the stable ID and disables resubmit. Inspected320px light review/dark error. Shortened the action label after first visual inspection and re-inspected the corrected rendering.

## Limits

No real message, Push, customer record or production mutation. Component services are fake; separate rules behavior is real-emulator-tested. Full500-user campaign, all filters, scheduled delivery timing and real FCM delivery are not newly proved. Inbox/history samples remain bounded. A newly started campaign after dismissing an uncertain result can still duplicate content, so the warning requires checking the visible operation ID first. Existing scheduled-inbox visibility semantics are unchanged. No APK/deployment or original score promotion,66.67% remains. Native309/public305 unchanged.
