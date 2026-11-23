# Selective external review integration r148

Private23November2026,19:48Cairo. Accepted fixed21 remains66.67%,8done/12partial/1notdone. No row completed by this increment, no deployment/publication. Original archives and frozen delivered0234c46 retained, not overwritten. Native307 exact6226075 predates this increment and must not be labeled source-matched to r148.

## Adopted and corrected
- Claude auth single-flight pattern adapted into testable createAuthSingleFlight utility.25concurrent requests share one sign-in/identity, restored user suppresses sign-in, rejected attempt permits retry. Existing cache-manager policy unchanged; no claim of A1root-cause fix.
- ChatGPT explicit section_inactive mapping/stop screen adopted. Inactive now also handled on API pagination. This respects an explicit received disabled response, not a new universal live kill-switch guarantee when direct reads/offline use never consult that API.
- Bundled catalog browse idea corrected to work on both directFirestore and publicAPI response paths, progressive25/50group controls, resets limit on filter change. IDs/barcodes deduped against remote records. Unknown classification remains unknown, bundled rows marked not dashboard-published. No data verification or production import claimed.
- Offline inventory and four CSV review queues retained as source-only checklists.44intercity,43train,68school,52seedproduct queue rows. School phone plus-prefix cells escaped as text for spreadsheets. No new clinical/source/fare/contact assertions.
- Claude connect-cancel/switch UX adapted but stale native completion global-stop branch rejected. Cancelling invalidates attempt and stops current work immediately; late completion is ignored, never globally stops a later player. Existing Java generation protection unchanged.

## Actual checks
838regular/85rules/lint/productionbuild pass. ActualReact component, mocked transport: directFirestore and publicAPI each expose progressive local browse,25→50groups, no horizontal overflow; explicit inactive response displays stopnotice with0brandgroups and no suggestion form. ActualReact mocked native bridge reproduced external defect before adaptation and verified after: Astart→cancelA→Bstart→Bplaying→lateAcomplete does not increment stop count or kill B.390pixels for browse/inactive/radio directly inspected. Auth runtime unit tests exercise25callers, restoration and error retry; not real-account or full login/session testing. Existing old auth source-shape test updated to locate extracted utility, not removed.

## Remaining and useful savings
No A1rootcause reproduction, physical radio/notification channel/background proof or full catalog/admin completion. Broad source data gaps unchanged. Native307 remains available privately for earlier scope but corrected radio/auth need a later source-matched candidate before claiming device verification. No extra CI queued here.

Concrete reused work: auth dedup design, disabled-response distinction, catalog browse starting point, source inventory/CSV queues, cancel/switch interaction idea. Work not saved: review, finding/correcting introduced stale-stop race and APIbrowse gap, runtime/UI regression checks, A1diagnosis/native owner testing/data verification. Cannot substantiate saved-hour total. This is useful partial implementation, not percentage promotion.

Release gates retained: compatible AppContentschoolFlow/schoolGuide/placeDetails/intercity server, transit old-tab compatibility decision, catalogImports(kindASC,atDESC) index, correct notes, exact signed source/hash/package/signer/version305upgrade/native repeatedProducts. Published305unchanged; no public release authority. No Pro/cosmetic policy change, free-only12API/signing/Firebase/privacy identities unchanged.
