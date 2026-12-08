# Code-first release split: verified capability map

22 November2026,21:20 Cairo. Planning answer to Ahmed's21:16 voice message, not a deployment approval. Based on the current unpublished2.10.8/build300 source. Production capability/state has not been rechecked; local working paths must not be called live.

## Answer

Yes, data work can continue without another APK where the installed app already has a compatible remote reader. That is true for meaningful parts of Rafeeq, but not all current data. A new dashboard button alone cannot make a bundled dataset remotely editable. Adding its missing reader/merge/validation path is app-code work and must precede a promise to update that category later without an APK.

The earlier all-work-before-release plan is superseded as a recommendation by this conditional code-first split. The original data/editor work remains in the backlog, not cancelled or marked complete.

## Concrete categories

| Category | What current source actually reads | Boundary and post-launch implications |
|---|---|---|
| Government service core records | Remote services collection overlays matching built-in IDs and adds new IDs. Existing dashboard service fields include name/docs/steps/fees/link/note/source. | Useful data correction after launch without an APK. Reference cache ordinarily2h, explicit refresh is rate-limited; not instant push. This does not change variant-specific fees. |
| Service request variants | settings/appContent updates existing variant name/docs/steps/note. | These fields are remote-capable in this candidate. Variant fees and new variant identities are not currently supported by that channel. |
| Ordinary rail list | transitData train rows replace built-in rows by normalized train number; fields include departure/arrival/class/fare/stops. | Ordinary supported train records can be corrected remotely. This does not update the separate dated ENR quote-evidence tables, source snapshots or metro route graph. |
| Intercity/bus/microbus data | intercityData and transitData are read at runtime. Bus/hub lists append remote records to bundled rows. | Do not describe all transport as replaceable: append behavior does not safely replace every existing bus/hub row. Metro remote records currently affect coordinates, not topology/stations/fares logic.2h cache applies. |
| Schools directory | Runtime schoolsCatalog records plus the synced directory document are merged with built-in schools. | Directory additions/corrections can be remote where the merge identity matches. Entry/section reopen or app restart can be needed. Admission-flow guides and bundled portal/catalog rules remain code data. |
| Published product records | Runtime product queries and existing public API fallback merge published records with seeds; exact barcode/history paths exist. | Product record additions/corrections are remote-capable. The bundled company cards, curated company identity/aliases/logos and the packaged Open Food Facts extract are separate and not made remote by this reader. |
| Parenting guidance | familyGuides remote collection is read and combined in the public guidance area. | Guidance additions are remote-capable;12h reference cache, not instant. Private family records are not this catalog and must not become a global admin-editable dataset. |
| Vaccine descriptions | settings/appContent supports existing vaccine name/method/place with source/date. | Does not change IDs, ages, doses, mandatory/optional flags, verification flags or saved ticks. Optional timing/dose review cannot be promised as a remote schedule update yet. |
| Embassy/visa notes | settings/appContent supports an extra sourced note on an existing embassy or visa type. | Core embassy addresses/phones/hours and visa eligibility/documents/steps/costs/medical-center lists are still bundled. A note is not a replacement data editor. |
| Site feature copy/train notes | settings/siteContent supports seven bilingual feature-copy groups and up to60 short train notes. | Working local end-to-end path. Notes do not alter fares or timetables. Other website static pages may be changed by hosting rebuild without an APK, but that is not the same as remote app data. |
| App configuration | settings/app is read on mount: notice, advice/templates, quiet-hour/radio override and existing settings. Versioned settings readers also cover liveControl/cardTemplates/profileAssets/productCriteria/entitlements. | Existing configuration can change without an APK only within implemented fields. Preserve existing entitlements/roles. General settings are not all live subscriptions and may require restart/rescheduling. |
| UI/native/bundled assets | Rendering/scroll/gesture/keyboard code, native permissions/audio channels/widgets/camera integration, route solver/topology, static data without a reader, packaged map/company-logo assets. | These require app code or asset/update delivery. They cannot be deferred under a promise of data-only updates unless their compatible remote path is added first. |

## What is actually proved

- Versioned AppContent and SiteContent publication, actual handler/readback/customer rendering, review/cancel, conflict, restore, failed commit/audit and invalid legacy input have local isolated proof. The publication route is not an untested design.
- The current two editors intentionally keep production publishing disabled. Compatible server/rules/editor rollout and inspection of existing production values/revisions must precede activation. The flag cannot simply be removed as a substitute for those checks.
- Some older collection editors write directly under existing rules. Their existence does not give them the stronger revision/audit guarantees of the versioned publication route. Relevant operation checks are inherited individually, not treated as proof of every imported data type.
- Remote readers and valid local writes are not proof that production has the matching handlers, rules, indexes, records or deployed editor version now. No new production check was performed for this answer.

## Smallest safe release scope

1. Freeze and ship the accumulated code fixes, including security/core-flow defects and data-truthfulness guards. Keep unresolved values labelled unknown/dated/partial; do not call sources verified to make release easier.
2. Choose explicitly between two real options. **Existing-capability split** defers remote-capable categories above but leaves specified bundled corrections requiring a future app update. **No-more-APK-for-deferred-data split** first adds and proves the missing readers/merge/validation paths for the specific bundled categories being deferred. The latter needs more code work but matches the stronger promise.
3. A broad dashboard/editor redesign and slow source-by-source research are not automatically APK blockers if the app already has the supported read contract. They can continue as web/server/data work after launch. Do not wait for them merely to make the original score reach100%.
4. Conversely, privacy/role boundaries, destructive-write safeguards, malformed remote-data handling, offline fallback, existing-record preservation, core-use failures and actual release/update identity are pre-release gates. Repeated/unexplained core freezes are not merely data polish.
5. Build and verify one final source-matched APK after the chosen code/reader gates close. Do the planned upgrade/relaunch/critical feature check, state physical-phone limits, and verify compatible release publication. No premature deployment, rule-only rollout or production editor activation.

## Critical path and timing

This split removes broad research completion from the release critical path for supported categories. It does not make missing readers or a final source-matched APK disappear. There is no defensible final release time until the scope of the two options is settled and the remaining code/native gates are measured. The capability decision can be made now from this map; it does not require another analytics audit. No new deadline or whole-product completion claim is made.

## Source anchors

Current source files: src/utils/refCache.js; src/utils/publishedConfig.js; src/utils/appContent.js; src/utils/siteContent.js; src/App.jsx; src/components/Transit.jsx; src/components/Schools.jsx; src/components/ProductsDirectory.jsx; src/components/Family.jsx; src/components/Abroad.jsx; src/components/VisaGuide.jsx; src/admin/AdminCatalogImport.jsx; src/admin/AdminAppContent.jsx; src/admin/AdminSiteContent.jsx; server/_contentPublication.js; server/_publishedSettings.js. Local proof history: docs/LOCAL_CONTENT_EDITOR_CANDIDATE.md and the individual evidence reports. This map is current-source grounding, not a production-state assertion.


## Decision and activation addendum,21:22

Ahmed approved the recommended existing-supported-channel code-first split. Necessary safety, core-use, fallback, compatibility and matched signed Android proof precede launch. Supported remote data correction and the full original scope continue after launch. The proposal above is retained as its historical recommendation, not a current pending decision. AppContent and SiteContent production publication remain deliberately disabled in this checkpoint; their local capabilities are not counted as operational production channels. Existing service/product/school/train channels are distinct. No new spending or destructive data/permission change is approved.
