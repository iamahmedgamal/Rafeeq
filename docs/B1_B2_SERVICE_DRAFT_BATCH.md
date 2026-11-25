# Service-editor operation closure, 26 November 2026

Local candidate after production b08accf. No production data access or writes.

## Closed locally

1. Nested service-case draft participates in parent refresh/remove/history/record-change and shared navigation dirty guard. Actual component replay: cancelled Refresh keeps read-count1 and exact draft; cancelled parent removal opens no review and keeps exact draft. Before fix Refresh silently unmounted draft. Positive discard Refresh increments reads to2 and resets child selection. A valid new case review then cancel preserves exact input.
2. Removing a saved cloud-service case reviews its stored identity, not an unfinished replacement fee. Before fix a malformed fee draft incorrectly blocked removal. After fix removal review displays exact stored case and an empty after-list; cancel retains malformed fee draft. No case-removal commit was attempted in this UI fixture.

UI proof uses actual AdminServices and child components with isolated in-memory read source and a transport that throws on writes. This does not substitute for full Auth/Firestore or production acceptance. Existing transaction tests remain separate. 320px review pixels inspected: scrollable long before/after, reachable confirm/cancel, source text wraps. The screenshots cover these specific operations, not every history/race path.

## Cross-editor acceptance added after review

Parent save now asks about the nested draft before opening review. Denial preserves both forms. Review cancel preserves both. A failing local transaction leaves both forms intact; a successful local transaction reloads only after explicit nested-draft discard approval. Actual parent commitServiceChange callback was exercised with in-memory transaction reads/writes, atomic staged commit and injected failure. This is not Firestore or provider commit acceptance.

History-by-identity passes the accepted navigation boundary to its inner history read, avoiding a second prompt. Child no longer registers a second shared navigation hook. Parent combines main/nested dirty state in one prompt. Actual component proof: denied history causes zero reads/one prompt; accepted history one source read+one history read/one prompt; shared navigation denied and accepted each emit one prompt with expected cancelability. The fixture dispatches navigation; it does not claim every browser-back/native path.

Reproduce isolated cross-editor proof: node harness-local/service-cross-editor-build.mjs, then python harness-local/service-cross-editor-proof.py. Requires existing Chrome, websocket-client and Node dependencies. Fixture is local only, no account/network credentials. Source routing assertions are supplemental, not behavioral proof.

## B2 source-backed field coverage map

This is implementation coverage, not factual verification or blanket all-editable certification. Each path names source owning its constraints. Existing publication/rollback support is not a claim that every combination has actual UI proof.

| Dataset | Editable fields and identity boundary | Review/publication/history path | Remaining boundary |
|---|---|---|---|
| Government services | name, online, docs, steps, fees, link, source, note; individual remote override or new service; serviceEditor.js | AdminServices → commitServiceChange → services customer/ref cache → serviceVersions restore | Does not edit every arbitrary legacy field or certify current fees. Document-key preservation only for matching items. |
| Nested cloud service cases | id/name/docs/steps/note/source; separate online/duration/fees/source; cloud parents only; ServiceRequestCasesEditor + serviceRequestCases.js | Same parent service review/atomic history; customer mergeServiceRequestCases; removal/restore stays with parent | No move to another parent; max20; built-in request identities use separate appContent path. Current batch closes draft loss and removal review, not all races. |
| Built-in request variants | name/docs/steps/note; custom-* case creation; separate logistics; appContent.CONTENT_KINDS | AdminAppContent → published settings review/version → mergeVariant consumer → version restore | No arbitrary built-in identity migration/deletion; no source certification. |
| Visa/country guides | custom country/type, eligibility/caveats, documents/classification/issuer, steps/where, costs/medical text, contact/notes; typed content kinds | Visa* editors → appContent review/version/restore → visaGuide merges | Published values remain sourced claims, not whole-country coverage. No invented final costs or clinical requirements. |
| Travel/consular references | country introduction/center fields, embassy address/phone/hours/url/note, consular docs/steps/note | TravelReferenceEditor/ConsularGuideEditor + appContent lifecycle | Existing reference identities mostly fixed; arbitrary schema/new center creation not established. |
| Schools | directory name/type/gov/area/address/phone/url/fee text; school flows/guides/document rows, custom document row | schoolEditor + School* editors; school history and appContent versions; customer consumers | Directory source sync/geolocation verification not supplied by editing. Every possible legacy structure unsupported rather than coerced. |
| Places | existing identity address/hours/phone/url | placeDetails content kind + appContent versions | No new place identity/coordinates/category authoring established here; source/usage rights unresolved per dataset. |
| Family guidance | Q/A/age-description with source; vaccine name/method/place only | familyGuideEditor + history; familyVaccines typed override | Clinical ages/doses/verification status and personal family records are not generic authoring. Preserve intentional restriction. |
| Transit | existing typed hubs/bus, train/intercity text/edit/create history | hubEditor/trainEditor/intercityEditor + transportHistory → customer data | Not full operator extraction/schema/source sync. Supplied train/SuperJet work held. |
| Product/boycott | catalog typed product create/edit/review/history and source classifications; separate identity/reference datasets | AdminProducts + catalog pipeline/customer directory | Does not establish editing every bundled alias/logo/company relation or licensed source freshness. |
| Site/app configuration | typed existing site content, website custom FAQ, supported app settings | AdminSiteContent/website review/version and customer consumers | Not arbitrary UI layout/code authoring; not every custom/legacy config branch accepted. |

Source inspection: src/admin/AdminServices.jsx, ServiceRequestCasesEditor.jsx, serviceEditor.js, serviceHistory.js, schoolEditor.js, familyGuideEditor.js, hubEditor.js, trainEditor.js, intercityEditor.js, transportHistory.js, contentEditorChoices.js, AdminAppContent.jsx, and src/utils/appContent.js/serviceRequestCases.js. Exact appContent field whitelist is CONTENT_KINDS, not prose above. Do not infer missing per-dataset proof from a generic lifecycle pass.

## Parked architecture

Self-delete bounded single commit refuses overflow/malformed reads. Existing family/username snapshots have no updateTime precondition; queries cannot exclude later writes; Auth can fail after data commit. A full concurrent/resumable job needs caller/write-path and durable-state design. No new rule, policy, job, collection or actual deletion is introduced by this batch.

## Next technical work

Prioritize specific editor/customer stale-state and exact rollback operations with deterministic offline/emulator proof. Do not turn the remaining-boundary column into permission for policy changes or production probes. Whole-data item audit follows technical completion; surfaced wrong guidance is corrected immediately. Frozen21-row score unchanged.
