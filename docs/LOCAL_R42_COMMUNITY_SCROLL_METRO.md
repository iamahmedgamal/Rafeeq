# Local checkpoint r42, 22 November 2026

This is unpublished source, still version 2.10.7/build 299. Published r35 is unchanged. Accepted broad-scope score remains 11/21. No whole-scope closure or physical-phone validation is claimed.

## Community deletion

- Explicit confirmation for the selected post, comment or reply. Cancel receives default focus.
- Exact target preview, cancellation without a request, actor binding before and after token retrieval, duplicate-submit guard and a 15-second end-to-end request deadline.
- A failed request retains the target and confirmation with an error. An already-absent target is described truthfully.
- Existing handler uses soft deletion. Copy says it cannot be restored from the app and that administration history may remain, not that all retained records are permanently erased.
- Actual UI plus actual handler against fresh synthetic Auth/Firestore passed post/comment cancellation, Escape, exact reply/comment/post deletion, simulated failure, double-click deduplication and retained-history reads. A never-returning token was bounded at 15 seconds without a delete request.

## Additional reproduced scroll traps

- Community profile plus session loss: before, login replaced the profile but body overflow remained hidden. Now session cleanup and visibility gates release it; actual wheel scrolling recovered and relogin did not reopen the stale modal. Profile request revisions also prevent late reads from reopening a dismissed/old-session dialog.
- Assistant inside a transformed fixed FAB wrapper: before, its fixed overlay collapsed to 44x44 while page scrolling was locked. The modal is now portaled outside the wrapper. Actual UI retained a viewport-sized overlay with the wrapper transformed, and repeated close/Back/Escape/overlap/unmount/hide tests still passed.
- Admin mobile drawer then desktop resize: before, responsive CSS hid the overlay but kept the lock. Now it closes at the desktop breakpoint; actual wheel scrolling recovered and returning to mobile kept it closed.
- The logged-out admin keyboard shortcut previously created an invisible locked command modal. It now does nothing without the visible authorized dashboard.
- These are specific reproducible fixes, not proof that every reported random freeze has been eliminated. No blind global unlock was added. Vault crypto/storage behavior was not changed.

## Metro organization

The actual Transit UI now uses a clear origin/destination header, fare/time/station metrics, colored route legs, a named transfer card and expandable intermediate stations. Existing save/share/expense/directions actions remain. Unsupported fastest/cheapest rankings were removed because no alternate modes were compared.

Existing solver fares and routes are unchanged. Fare is identified as the app's recorded tariff; time is approximate and excludes waiting. The count includes boarding and destination stations. A selected fourth-line planning route has an explicit non-operational warning. Competitor screenshot values were not imported. Ahmed's 16:43 correction changed the long-route ticket label from gold to yellow, without changing the fare.

Actual UI proof covered a transfer route, station expansion, saved-trip action, mobile, desktop, light/dark and fourth-line warning. The decisive previews were visually inspected. The corrected yellow-ticket preview supersedes the earlier gold-label preview.

## Data truth

Known current extract: 910 rows, 910 distinct checksum-valid GTINs, 411 nonblank distinct brand strings, 330 blank-brand rows; all 910 boycott classifications unknown. Public/source JSON copies are identical. These are not complete Egyptian market coverage or physical product-label verification. DATA_COVERAGE.md and DATA_SOURCES.md were corrected to stop claiming no external database exists. An unsupported historical school-permission assertion inside the old documentation was removed; it was not used to authorize any import.

Logo coverage in this checkpoint is still 27/56. The newly delivered 26-asset research archive is held separately for identity/rights/contrast/security/pixel review and is NOT integrated in r42. Three research gaps remain; do not substitute Lay's for Chipsy.

## Repeatable local evidence

- `harness-local/community-delete-proof.cjs`
- `harness-local/community-session-proof.cjs`
- `harness-local/admin-drawer-proof.cjs`
- `harness-local/assistant-scroll-proof.cjs`
- `harness-local/metro-route-proof.cjs`

The synthetic fixture seeder expects a fresh emulator instance, so run each emulator proof in a separate `firebase emulators:exec` invocation. Community proofs use an emulator web build at `/tmp/dist-emu`; no production data was edited or deleted. Browser harnesses block external HTTPS and use local synthetic data. Source helper paths are local proof scaffolding, not a production dependency.

Full validation is recorded in the checkpoint report. Firebase/rules/signing/update identity and the 12 API function files are preserved.
