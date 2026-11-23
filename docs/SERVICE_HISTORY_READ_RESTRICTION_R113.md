# Approved service history read restriction, r113

## Authority and exact change

Ahmed approved closing public reads of the internal historical service snapshots at14:09:36Cairo on23November2026, replying to the14:07:58plain-language clarification that this is internal history, not the customer service guide. Approval message: `wamid.HBgMMjAxMDI3MzQ1MDIwFQIAEhggQUM5NDU1ODlEMjg0RkMyQ0RCNjMxMjY5Mjk3NjdFM0MA`. Original clarification and approval were inspected in supplied authenticated conversation context. Parent scoped execution to the existing serviceVersions read boundary only, preserving roles/writes/data/customer services.

Changed exactly one production clause:

`match /serviceVersions/{id} { allow read: if can('services'); allow write: if can('services'); }`

The old read predicate was true. The write predicate is unchanged. No new role, endpoint, collection, history architecture or stored data mutation. This is a specifically approved live rules correction, separate from unpublished app/dashboard changes and build305.

## Verification

- Deployed rules were read from the actual Firebase console editor and matched the private worktree byte-for-byte before the edit.
- Before SHA256:9af5ad3a39d9c2644d54985edca5295df95eb3e9c1adf21ee15019aaa2fc8ed2.
- Candidate and fresh reloaded published SHA256:0e289c719d5a114a19e9df567b85d4d7524dc224b50a611c6a4b7887d692ccb2.
- Exact deployed rules plus the one-clause restriction passed28emulator assertions: six denied caller classes (unsigned,anonymous-auth,ordinary member,catalog,tickets,settings) and three allowed classes (existing services,super,owner), each document/query/create boundaries, plus preserved public service query. These tests use local synthetic identities only, no live staff/account creation.
- Live unauthenticated projected history query limit1:HTTP200/zero before,HTTP403after.
- Live existing owner projected history query limit1:HTTP200/zero after.
- Live unauthenticated customer services projected query limit1:HTTP200/one after. Returned value not retained.
- A fresh console tab showed the published14:19revision with no unpublished draft and exact final bytes. Screenshot inspected. No personal exposure established: bounded pre-check found no documents, not proof of a full census or historical absence.
- Canonical suite after restriction:776regular tests,85rules/handler test files/subtests,lint pass. The new access file executes28assertions. Last production build is unchanged r112app source; this rules-only change has no binary change.

## Console recovery

Normal full editor fill changed visible DOM but not internal state; keystroke full-buffer attempt timed out with a partial unsaved draft. Neither was published. The tab was closed. Fresh editor was checked at original bytes. Successful edit selected only the literal true on the serviceVersions line and typed the new predicate. Entire internal buffer matched the exact one-clause candidate before Publish. Fresh published reread matched after Publish.

## Evidence

Source URLs:
- https://console.firebase.google.com/project/rafeeq-22196/firestore/databases/-default-/security/rules
- https://firestore.googleapis.com/v1/projects/rafeeq-22196/databases/(default)/documents:runQuery
- https://rafeeq-eg.vercel.app/#admin

`tests/emulator/serviceHistoryAccess.test.mjs` preserves the caller matrix. Research files retain before/after rules, aggregate-only live receipts and test logs. No auth token, private source record or personal values retained. No new fixed21row promotion, score59.52% unchanged. Broader app changes still private, published305unchanged.
