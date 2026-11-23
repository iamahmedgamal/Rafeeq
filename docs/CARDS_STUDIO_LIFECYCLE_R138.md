# Cards Studio lifecycle r138

Private B1 continuation,23November2026. Fixed21score remains64.29%, no row promotion. No publication, role, entitlement, external message, endpoint or policy change.

Cards Studio now protects card/new-card switches, refresh and shared dashboard navigation/unload from dirty-draft loss. All draft controls lock during initial load, review and save; synchronous mutation lock prevents duplicate writes. Captured operation review names exact card/version, public-versus-private state, text/source/type/palette and daily pin/hour/interval/notices/date window before save. Restore explicitly names version, template count/date and replacement/discard scope. Cancel keeps drafts, failed save disables confirm and retains draft. Existing server revision guard unchanged.

Fixed independent-draft bug: saving daily-card settings no longer clears the open unsaved card. Daily-only action clearly says it does not save or discard card edits. Successful card/restore still resets selected card as intended; failed refresh leaves drafts and closes publishing until source is read.

821regular tests/85rules-workflow/lint/build pass. Actual built dashboard+real local account publication handler: new-card review/cancel; canceled card switch/refresh preserve draft; daily-only commit preserves open card draft; confirmed private-card commit visible; paused commit locks form; competing version rejects save and stale confirm disabled with draft preserved.390lightreview/320darkconflict actual pixels inspected after final source/details added. Restore confirmation and publication-state branch were implemented but not separately forced in browser. No external/public card was published in QA; only isolated local synthetic records. History remains latest10, no claim full-history browser.

Reload follow-up: emulator-only forced-long-polling experiment delayed but did not remove navigation stall; experiment discarded, no Firebase transport change retained. r137bounded failclosed retry remains, original root cause open.

All unpublished. Native306predatesr126-r138. Future release retains compatible server kinds schoolFlow/schoolGuide/placeDetails/intercity; coordinatedr133bound-transit server/admin; catalogImports(kindASC,atDESC)index deployment; corrected inherited notes and finalsource-matched signed binary under explicit permission.
