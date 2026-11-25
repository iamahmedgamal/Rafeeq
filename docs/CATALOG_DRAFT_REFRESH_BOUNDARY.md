# Family/transport editor refresh safety, November26

Actual fixes in AdminFamilyGuides and AdminTransitRecords: a failed fresh list read no longer destroys the open unsaved editor. Clearing editor/form occurs only after successful replacement. Permission sits at the loader boundary, including retry, so a retry cannot silently discard a retained draft. While the read is pending, form and shared navigation are blocked. Append paging does not discard drafts.

Actual component local proof runs with independent synthetic read provider and a writer that always refuses. Both original components fail the assertion that the editor is still present after failed refresh. Patched components pass denied refresh zero reads, failed refresh exact text and dirty navigation guard retained, denied retry zero further reads, held retry freezes form/navigation, successful allowed retry replaces list and closes draft.

Reproduce: `node harness-local/family-draft-refresh-build.mjs`, then `python harness-local/family-draft-refresh-proof.py`, and `python harness-local/family-draft-refresh-proof.py '?transit'`. The latter exercises the actual intercity branch, not supplied transport records.320px failure-state pixels inspected for each actual editor, retained input and retry are reachable and readable.

This closes a concrete draft-loss branch in B1/B2, not whole operational/universal-schema acceptance. No real account, transport dataset import, provider calls, policy/rules/config/native change or production write. Existing transaction/history/source-coverage boundaries remain unchanged.

Pending initial-read expansion: add controls and history are disabled before any editor exists. edit/abandon checks loading at callback boundary, so an exact-lookup edit callback captured before loading also cannot open an editor while pending. Actual held-initial-read tests invoke disabled add/history and retained exact-lookup callback, asserting no competing editor/history. Search remains enabled.
