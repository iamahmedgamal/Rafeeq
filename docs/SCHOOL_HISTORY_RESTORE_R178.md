# Individual school history and restore, r178

Local implementation, not deployed. Individual school save, removal, and restore now create a dedicated before/after version in the same transaction as the record and exact-target audit. The new manager history panel opens a school by identity, including a deleted record, previews both states, and restores the selected before-state with confirmation. Restoring a null before-state removes only the cloud override, not a bundled school.

Every mutation compares the complete current snapshot. Restore also checks the complete selected historical source and its school identity. New version collision aborts the operation. Existing unknown fields and old evidence dates are restored exactly, not recast as newly verified facts. History query is bounded101 entries and says it may not be the complete or latest history. No backfill is claimed for edits before this feature.

The new schoolVersions collection uses exactly the existing catalog-or-services staff permission boundary. It is not publicly readable. No new staff role or live grant is introduced. The local rule change has not been deployed.

Validation:905 regular tests passed; lint and production web build passed. Prior full90 rules tests passed, plus dedicated actual-rules test passed for catalog/services access, support/public denial, failed-audit atomicity and valid paired save/history/audit. Actual built full dashboard with real local Firestore exercised save/history, restore review/cancel, restore and preserved custom fields, deletion, deleted-school history and recreation. Inspected final390light and320dark restore previews with LTR JSON, visible caveat and fixed action buttons. Unit tests also reject stale current data, history collision, wrong school identity and malformed restore source.

First UI harness exposed a self-disable interaction between modal review and its parent guard. Fixed before successful rerun. No CI, push, live reads, deployment or publication.
