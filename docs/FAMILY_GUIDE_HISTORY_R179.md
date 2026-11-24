# Family guide history and restore, r179

Local implementation only. The family guide manager now saves a before/after version atomically with each new individual save, creation, removal and restore. A separate history panel opens a guide by identity, including a deleted guide, previews the saved before-state, and restores it after confirmation. A null before-state removes only that cloud addition. Built-in guides and previous audit/history records remain.

Restore compares the full current record, the selected historical source and its guide identity. Version collision, stale state or changed source stops the entire transaction. The existing reference cache is invalidated on success. History remains bounded101 with an explicit incomplete/not-necessarily-latest warning, and does not claim retroactive history.

The new familyGuideVersions collection follows exactly the existing catalog-or-settings permission boundary. Public and support-only readers are denied. No live role or permission was changed. The rule change remains local.

Validation:906 regular and92 full rules/emulator tests passed; lint and production web build passed. Actual built dashboard and real local Firestore tested edit/history, restore review/cancel, save, deletion and deleted-guide recovery with unknown fields retained. Inspected390light and320dark restore previews. Rules test covered catalog/settings access, public/support denial, failed-audit atomicity and valid paired save/history/audit. Unit tests reject stale state, wrong guide identity, history collision and unsupported restore source. No CI, source push, production reads or deployment.
