# Government service history and restore, r158

Private implementation evidence, 23 November 2026. No public deployment, APK, rules change or score promotion. The accepted 21-row score remains 66.67% (8 DONE-LOCAL, 12 PARTIAL, 1 NOT-DONE).

## Closed workflow gap

The government-service editor now stores schema-versioned before/after snapshots for save, removal, restore and addition of missing built-in records. Individual changes commit the current record, version and audit entry in one Firestore transaction. Seed additions store their snapshots in the same transaction as the seed audit. Historical data from before this change is not invented or backfilled.

An authorized editor can open service history, inspect full snapshots, review all changed fields, cancel without writing, and restore the selected change's previous state. A restore archives the state it replaces. Restoring an absent prior state removes only the cloud override. Built-in fallback behavior remains explicit. A deleted custom service is reachable by its known ID through the history lookup, even after it disappears from the catalog.

The transaction rejects a stale current record, version-ID collision, changed source history or source belonging to another service. Unknown metadata is preserved in snapshots. Restoring old dates does not claim fresh verification. User document checklists and unrelated records are not changed. Existing permissions for serviceVersions remain unchanged; ordinary users cannot read private history.

## Evidence

- 862 regular tests, lint and production build pass. Existing Vite large-chunk warning remains.
- Full Firestore emulator suite: 86 tests pass, including the new history test.
- Real rules test checks atomic save, delete, restore, ordinary-user denial, stale current state, concurrent writer conflict and modified history rejection. A pre-existing audit document forces an actual denied audit update, verifying that neither the service nor its history snapshot changes.
- Actual React editor on local Auth/Firestore emulators at 320px: save, history, restore-review cancel, exact restore with extra metadata retained. Seed additions and rollback-to-absence also pass.
- Actual dashboard to customer app: save/readback, restore, delete custom service, open deleted history by ID, restore deleted service and customer readback pass. The original checked document stays checked; a document added by the undone edit disappears. The fee remains explicitly unconfirmed.
- Inspected light/dark history, readable full-field restore modal and 320px customer readback pixels. Screenshot files are supporting evidence, not a release claim.

## Limits

- A history query shows at most 101 matching source records, sorted locally. At that cap the UI says it is incomplete and may not contain the newest records. Restore applies only to the selected snapshot. No full-history pagination claim.
- Deleted-service lookup needs the known service ID; it is not a browse-all-deleted-services directory.
- Legacy snapshots remain readable but cannot be restored through this schema's restore control.
- Source truth and broad government-data coverage are not closed by an editing workflow. A4/B2 remain PARTIAL.
- Browser/emulator proof is not physical Android or production proof. The long integrated test uses a test-only browser network reset before customer reload to avoid the separately isolated local HTTP-emulator socket-pool starvation. No application transport change was made and no native freeze root cause is claimed.

## Reproduction assets

- src/admin/serviceHistory.js
- src/admin/AdminServices.jsx
- tests/serviceHistory.test.mjs
- tests/emulator/serviceHistoryAtomic.test.mjs
- harness-local/service-history-r158-proof.cjs
- harness-local/service-history-r158-integrated.cjs
- harness-local/cdp-r158-netlog.cjs (local diagnostic/test transport only)

All fixtures are fictional and local. Public release remains gated separately.
