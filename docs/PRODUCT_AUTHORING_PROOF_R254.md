# Product authoring review and lifecycle

24 November2026,18:45 Cairo, local only.

Product preview previously exposed name/source/campaign but omitted most of the normalized record being committed. Added the full normalized record and evidence to the review before its checkbox, including separate brand/parent identity and alternatives. Hide confirmation now names the exact product and UID plus saved classification, retaining history and cancel semantics.

Actual dashboard/API/emulator proof: create a fictional unknown product with separate brand/parent and sourced alternative; confirm preview contains all; publish and read back unknown/listed; concurrent revision rejects an attempted edit and retains draft; refresh exact target; cancel hide preserves publication; confirmed hide retains exactly two history decisions. Classification policy unchanged, no factual product claim made from fixture sources.

Inspected actual dark320px full-preview screenshot: review and confirmation remain inside viewport, long fields wrap and JSON scrolls vertically. Native confirmation body asserted separately.961regular tests,lint,production build and isolated current emulator build pass. Rules unchanged since98pass. No live products/owner policy/source publication.

Remaining: every image/import/category/criteria combination, full source coverage, historical schema and multi-session permutations. This closes a concrete review-visibility gap, not the whole product outcome.

r255 readability correction,18:48: primary approval view now uses Arabic field labels and grouped normalized identity/source/classification/category/aliases/alternatives/evidence values. Source URLs are links; selected uploaded image is shown rather than its base64. The full JSON is optional collapsed diagnostics, no nested primary-review scrollbar. Evidence is derived with the same normalization as the backend, rather than showing unused draft evidence. Re-ran actual publish/conflict/hide lifecycle and961tests/lint/current build. Inspected both identity/source and alternatives/classification dark320px screens. No claim that this is a real source verification.
