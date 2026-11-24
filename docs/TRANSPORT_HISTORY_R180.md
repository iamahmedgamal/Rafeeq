# Transport record history and restore, r180

Local implementation only. Existing intercity, hub and independent bus saves, plus cloud transport removals, now save before/after versions with their exact-target audit in one transaction. Both transport record panels have history-by-identity, including deleted-record recovery, captured preview/cancel and confirmed full-state restore.

History identities include collection plus record identity, so equal IDs in internal transit and intercity cannot cross-bind. Restore checks full current record, saved version, source identity and collision before writing. Existing fields and old verification dates are restored exactly as historical data, never promoted as a new check. Reference cache invalidates on success. Display is bounded101, explicitly not necessarily latest or complete. No retroactive history claim.

New transportVersions access matches exactly the existing catalog-or-services staff boundary. Public and support-only access denied. No live role, grant, rule or data was changed.

Validation:907 regular and93 full rules/emulator tests passed; lint and production web build passed. Actual full built dashboard and local Firestore exercised intercity edit/history, review/cancel, restore, delete, and recovery of a deleted record with custom fields retained. Inspected390light and320dark previews. Rules test covers catalog/services versus support/public and denied-audit atomicity. Unit test additionally rejects stale records, history collision and same-ID source from the other transport collection. First harness reused a top-level variable in browser evaluations, corrected the harness and reran successfully. No CI, push, production reads or deployment.
