# School directory manual authoring, r159

Private local implementation, 23 November 2026. Closes a missing B2 operator workflow, not all school coverage or universal editing. Original 21-row score remains 66.67%. No production data change, deployment, API, rules, role or APK change.

## Workflow

The existing paged school manager now supports reviewed edit of a cloud directory row and creation of an independent cloud school. Fields: name, type, governorate, area, address, phone, HTTPS website and indicative fee text. Existing IDs, extra metadata and unknown fields are preserved. Bulk synced-directory documents are not treated as individual schools. This does not create an editor for built-in school identities or import new source data.

Each proposed change requires a valid HTTPS source and a real nonfuture source-read date. This is an unconfirmed manual entry, not an official verification. Nonempty published fields cannot be silently cleared through blanks. The modal shows changed fields, source, date and the unconfirmed status. Cancel writes nothing. Current record and a before/after audit commit atomically. A changed/missing baseline stops saving and leaves the draft. Dirty navigation and in-flight guards cover the form. Existing read/delete/import behavior remains.

Changed fields lose their old field-level evidence rather than inheriting official attribution. The customer merge explicitly accepts those unconfirmed corrections while preserving evidence for unchanged fields. Identity/address/area/governorate corrections demote coordinatesVerified to false while retaining coordinate data; stale coordinates cannot remain a verified route pin. The customer card displays the manual-entry source and date with an explicit unconfirmed label. No claim that a provided source was independently verified by the software.

## Proof

- 866 regular tests pass; lint and production build pass. Existing large-chunk warning remains.
- Full Firestore emulator suite: 87 tests pass.
- Actual-rules school transaction test covers catalog-authorized update/create, ordinary-user denial, stale baseline and forced existing-audit update denial with no school mutation.
- Actual 320px editor proof: edit, review cancel with no write, exact save with unknown fields retained, concurrent change rejection, independent create, denied-source recovery, target-specific audit.
- Actual integrated dashboard save and customer directory readback: changed name/address, manual-source warning, old official address evidence absent, unchanged phone evidence retained, no verified coordinate link. Light/dark 320px customer pixels and review/conflict pixels inspected.
- The customer test filters the directory before looking for its fixture, because the customer list initially renders 25 schools. This is a test correction, not a claimed app defect.
- A test-only browser network reset before reload avoids the separately diagnosed local HTTP-emulator socket limit. No application transport change or Android freeze claim.

## Limits

The existing customer query remains capped at 400 rows and the admin search covers loaded pages only. New independent rows do not automatically become corrections to built-in rows with different identities. Reopening the customer directory fetches managed rows, not instant push. No history browser/restore for these school edits in this change; the audit retains before/after. Sourced directory completeness, all built-in fields and physical-device proof remain open. This is private workflow closure, not a score or publication claim.

Reproduce with tests/schoolEditor.test.mjs, tests/emulator/schoolEditorAtomic.test.mjs, harness-local/school-editor-r159-proof.cjs and harness-local/school-editor-r159-integrated.cjs, using fictional local fixtures only.
