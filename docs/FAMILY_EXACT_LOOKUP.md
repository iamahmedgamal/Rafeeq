# Family-guide exact identity access

AdminFamilyGuides now shares the existing single-record identity lookup used by schools/transport/products. An owner/editor can retrieve a known off-page guide without paging through unrelated records. It does not search all names, list all records, create a duplicate or replace bundled guidance.

Actual component proof: exact lookup performs1single read and0list reads, opens supported Q/A editor from loaded identity, preserves unknown extra fields in read result, rejects malformed Q/A edit without coercion, and distinguishes not-found, source failure and successful retry. Existing editor publication uses the same captured review and atomic change/history path; this batch did not execute a save or make a production read.

Malformed/unsupported records remain readable as raw details, but no edit entry is offered. Existing role, dirty/pending-state and history boundaries remain.320px actual component pixels inspected: identity, selected question, raw-details toggle and edit action fit.

Repro: node harness-local/family-exact-build.mjs then python harness-local/family-exact-proof.py. Synthetic provider only. This adds a concrete missing B2record-access path and does not close universal authoring/data coverage or B1/B2as a whole.

## Same-schema legacy failure closure

Existing list rendering crashed the whole section when an archived Q/A field was an object/array. List labels/text now use the same safe display primitive, malformed records retain their identity and readonly detail access; edit entry is disabled both in list controls and callback. Source serializer also rejects explicit false/0/empty-string type rather than treating it as absent. Absent/null and qa remain supported.

Actual old component with a malformed list fails because malformed identity never renders; patched actual component renders both malformed and supported rows, malformed editor disabled and supported editor enabled. No legacy record is rewritten. Serializer regression verifies extra root fields survive a proposed edit; contentEdit is intentionally replaced with current fields/source/date/unconfirmed status rather than preserving previous certification metadata. This is local serializer proof, not a new save/commit claim.
