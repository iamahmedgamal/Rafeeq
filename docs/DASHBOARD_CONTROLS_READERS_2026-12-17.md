# Dashboard controls and who reads them

Every switch, limit and field the dashboard can publish, against the code that reads it. Written
2026-12-17 after the review item that removed the site banner switch: a control with no reader reads as
control the operator does not have, and the operator only finds out when nothing changes.

How to re-run any row: grep the field name across `src/` (leaving out `src/admin/`), then `api/`,
`functions/`, `server/`, `workers/`, `scripts/`, then the native checkout. A field that appears only in its
own schema and in the screen that writes it has no reader.

## Published config kinds (10)

| kind | state | reader |
| --- | --- | --- |
| `appContent` | wired | 36 item kinds, every one read: `src/utils/placeContent.js:4,7,8` (placeServices/placeDetails/placeCreate) · `src/utils/schoolContent.js:10` + `src/components/Schools.jsx:204,205` (schoolDocument/schoolFlow/schoolGuide) · `src/utils/travelContent.js:4,7,11` (travelOverview/travelCenter/visaContact) · `src/utils/visaDocumentOverrides.js:6` · `src/utils/embassyDetails.js:3` · `src/utils/uiText.js:279` · and the merge helpers in `src/utils/appContent.js` (`mergeVariantOverrides`, `mergeVisaCreations`, `visaNoteFor`, `visaProcedureFor`, `visaEligibilityFor`, `visaPracticalFor`, `consularGuideFor`, `mergeEmergency…`, `mergeSchoolPortal…`, `mergeAbroadService…`, `mergeMetro*`, `mergeIndependence…`, `mergeOfficialSource…`, `mergeSocialLink…`, `mergeNileBus…`, `mergeVaccineEvidence…`, `mergeHoliday…`), each with at least one call site outside the dashboard |
| `siteContent` | wired | `src/site/SiteLanding.jsx:249` (`featureCopy`) · `src/components/EnrDayBoard.jsx` (`TrainNoteRow`) via `src/components/Transit.jsx:799` |
| `productCriteria` | wired for `version`; `required` is dashboard-only | `version` → `src/utils/products.js:181` (`currentProductClassification`). `required` → `src/admin/AdminProducts.jsx:53,66,160,236` only; `productEvidence` has one call site, `AdminProducts.jsx:160`, so the required dimensions are a review-form rule, not an app rule |
| `brandReference` | wired | `src/utils/useBrandReference.js:9`; fields read: `checkedAt` (12 sites), `prefixes` (5), `note` (4), `prefixBasis` (3), `company` (3) |
| `cardTemplates` | wired | `src/components/CardsGallery.jsx:51` · `src/App.jsx:1601`; `palette` → `src/utils/studioCardImage.js:101` · `published` → `src/utils/dailyCards.js:42,75,85` · `attribution` → `src/utils/dailyCardLog.js:19` |
| `profileAssets` | wired | `src/App.jsx:1608` and `src/components/Community.jsx` through `visibleProfileAsset`; `image`/`kind`/`access`/`enabled` at `App.jsx:884-886,900`, `motion` at `src/components/AvatarSvg.jsx:464` |
| `prayerCard` | wired | `src/components/HomeHub.jsx:52`, background `src` at `HomeHub.jsx:334`. A row's `name` is an operator label only |
| `cairoBusTariff` | wired | `src/components/Transit.jsx:292-293` via `cairoTariffBusRows`; `note` reaches the screen at `src/utils/cairoTariffBuses.js:50` |
| `liveControl` | wired | banner and cards: `src/components/HomeHub.jsx:361`, `src/App.jsx:1600,2347`. `banner.showOnSite` had no reader at all — see below |
| `entitlements` | wired except seven keys | see the limits table |

## Entitlement limits (14 on the plans screen)

| limit | state | reader |
| --- | --- | --- |
| `proMembers` | wired | `api/family.js:144,256` |
| `renewalGraceHours` | wired | `server/_renewalGrace.js:31` |
| `reminderGraceDays`, `proNoticeFinalDays` | wired | `src/utils/proNotices.js:14,26` |
| `freeDocuments`, `proDocuments`, `documentMiB`, `vaultMiB` | wired | `src/components/Vault.jsx:52,53,58,273,785-788,886` |
| `freeReminders`, `proReminders` | off the screen (`b588007e`) | none anywhere. Leftovers of the health hub, removed 2026-12-11 |
| `proNoticeLeadDays`, `proNoticeAtExpiry`, `proNoticeFollowUpDays` | off the screen (`b588007e`) | none anywhere. `proNotices.js` reads `proNoticeFinalDays` alone |
| `freeChildren` | off the screen (`b588007e`) | none anywhere: the app never reads it and `api/family.js` checks `proMembers` alone. **Open product question** — see below |

The native app carries the same numbers as data-class defaults in
`app/.../pro/ProCopy.kt:7-8`; a copy is not a reader. The keys stay in the schema
(`src/utils/entitlements.js`) so older published versions still validate, and
`UNWIRED_ENTITLEMENT_KEYS` next to `ENTITLEMENT_BOUNDS` is the one list both the comment and the screen use.

## Fields that are stored and never displayed

| field | where it is collected | why nobody sees it |
| --- | --- | --- |
| `siteContent.features[*].source`, `reviewedAt`, `reviewedBy` | `src/admin/AdminSiteContent.jsx` | `featureCopy` returns `title`/`body` only (`src/utils/siteContent.js:60-65`), so the provenance is published and never shown |
| `liveControl.cards[*].source` | `src/admin/AdminLiveSettings.jsx` | read only by the publish gate (`src/utils/liveControl.js:35`): it forces a source on a claim, and no screen prints it |

## Changed on 2026-12-17

| change | commit |
| --- | --- |
| `liveControl.banner.showOnSite`: switch and review line removed, replaced with «البنر بيظهر في التطبيق بس» — no screen read the flag, and `SiteLanding.jsx` never renders a banner | `da6891e7` |
| seven entitlement limits off the plans screen (six unread, plus `freeChildren` pending a product answer) | `b588007e` |
| `proExpiryReminders(expiresAt, graceDays, policy, opts)` lost its unused `graceDays` parameter | `b588007e` |
| `siteContent.trainNotes` wired to the train cards: `trainNoteFor` in `src/utils/siteContent.js`, `TrainNoteRow` in `src/components/EnrDayBoard.jsx` on both card types, passed from `Transit.jsx:799`; test `tests/trainNotesReachCard.test.mjs` follows the published value to the rendered markup | `f89ac800` |

## Open question for the owner

> The dashboard says Free has a child limit, and no code enforces it — wire it (block adding beyond the
> limit) or drop the limit from the plan?

Recommendation on file: wire it in `api/family.js`, the place that already enforces `proMembers`, and block
only new additions so an account already above the limit keeps its members. If Free is not meant to have a
child limit at all, remove it from the plan itself rather than only from the screen.
