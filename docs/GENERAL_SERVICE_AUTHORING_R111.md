# General service authoring safety, r111

Private original B1/B2 continuation, 23 November 2026. Replaces the old general service form in the actual dashboard. No release or production mutation.

## Completed behavior

- Existing service documents are read from the server before editing. The form shows the effective built-in plus remote record, including partial overrides, without saving empty values over unshown built-in fields.
- Stable target ID is visible. New records receive one reserved Firestore ID at review, not a time-based ID recreated on retries.
- Human-readable before/after review shows actual changed fields, fee amounts and their evidence states. Cancel writes nothing and keeps the draft. Review supports focus containment, Escape/Back handling, scroll lock and a bounded scrolling body with reachable action footer at390x320.
- Save uses a transaction comparing the complete stored baseline with the fresh record. Concurrent edits to unknown metadata or evidence are conflicts too. A conflict retains the draft and disables repeated confirmation until review is canceled/reloaded.
- Unknown/unshown fields are preserved. Unchanged fee rows retain metadata; changed fee rows retain same-label metadata but become unconfirmed. The general edit clears the old checked-field scope and carries invalidated keys into unresolvedFields. Old sourceUrl/checkedAt and general source stay intact; new entry source/date/field list is separately stored under contentEdit. No new verifiedAt stamp or official approval is invented.
- Customer service view visibly labels the manual entry as unconfirmed and distinguishes its source/date from the old general source. A fee with unconfirmed state does not become a current total.
- Changed document lists keep checklist identities for identical retained text, including reorder and duplicate text. Newly introduced document text gets a new key, so a legacy checked index does not silently tick a different new document. Old local checklist data is not deleted or migrated. Variants keep their independent historical keys.
- Sidebar/sign-out/Back navigation uses the existing shared draft boundary; component local target switching and reload ask before discarding a dirty draft. Save-in-flight blocks navigation. Malformed unsupported legacy row structure stops editing rather than silently dropping it.
- Removal names the exact service and ID. For a built-in identity it explains that removing the remote override restores bundled data, not erases the service. Cancel does nothing; confirmed removal compares the fresh stored baseline and atomically writes an audit record. Seed-missing remains a separate reviewed transaction preserving every existing record.
- The customer merge now also handles confirmed empty remote results. This fixes a stale overlay remaining visible after the last remote record is removed and the user refreshes. Unavailable/null results are not interpreted as deletion.

## Actual proof, not production QA

`harness-local/service-editor-proof.cjs` runs the real component with isolated Auth/Firestore and blocked external browser traffic. It covers source denial/disabled editor, retry, actual target selection, review/cancel with unchanged source, draft-discard cancellation, confirmed save with retained unknown fields/old provenance, unconfirmed fee state, stale full-record conflict and retained draft, explicit target/fallback delete warning, delete cancellation and confirmed removal.

`harness-local/service-editor-integrated-proof.cjs` mounts the real dashboard Services route, cancels sidebar departure with a dirty draft, checks beforeunload protection, reviews/saves through the actual transaction, and opens the actual customer service screen. A retained legacy checked document remains checked after a new document is inserted before it. New document is unchecked. Preserved steps and unconfirmed fee/manual-source notice are present. This proves the new editor is routed, not only a detached preview.

- Component proof passes in its own fresh disposable emulator session.
- Integrated proof passes in a separate fresh disposable session. Running both fixture scripts in the same session caused an expected duplicate-account seed failure; no combined pass is claimed.
- Integrated harness initially read before the list finished, then hit evaluation scope/newline errors. Fixed readiness/script scoping/escaping and reran fresh. These were harness errors, not declared app failures.
- First review pixels exposed raw JSON fee display. Replaced with human-readable fee lines and reran component proof. Final390review,short390x320review,320dark conflict,390customer and320dark customer pixels inspected. Narrow text wraps; action footer remains reachable. Actual customer FAB remains the existing floating button and can overlap content transiently, no broad FAB closure claimed.

## Verification and limits

775regular tests,84rules/handler tests,lint and production build pass. Existing large-chunk warning remains. Emulator build and final separate UI proofs passed. No new endpoint/rules/role/entitlement/signing/package/Firebase identity change. No production record/notification/payment/version update.

The source file `src/admin/AdminServices.jsx` is now the live Services dashboard route. Old whole-document form and redundant parent service subscription were removed. Pure behavior is in `src/admin/serviceEditor.js` and `src/utils/serviceCatalog.js`. Tests cover metadata,evidence,incomplete input,unsafe links,checklist identity and empty-confirmed/null-unavailable catalog behavior.

This is a coherent original authoring-flow closure, not full B1/B2 completion or every catalog editable. There is no immutable service-content version/restore UI in this direct service collection flow; audit records remain, but not a full historical content snapshot. Full original dashboard operation/scale/source and physical-device requirements remain open. No additional fixed21row promotion. Accepted score stays59.52% from B4only. Published305 remains unchanged; later authorized consolidated deployment needs the new reader/editor/zero/referral/price changes verified together.
