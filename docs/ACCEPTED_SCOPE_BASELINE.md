# Rafeeq accepted-scope baseline (historical draft, 2026-11-22 08:45 Cairo)

This is the historical morning snapshot, not the current completion report. See [current local candidate](LOCAL_CONTENT_EDITOR_CANDIDATE.md) and the root [launch-readiness summary](../LAUNCH_READINESS.md).

Source of the list: Ahmed's messages on 21-22 November. Some early messages were available only as short previews when this draft was recorded. The list is not exhaustive. Examples do not reduce the requested scope.

Status values: DONE-LOCAL (in the 2.10.7 working tree, tested, not published), PARTIAL, NOT-DONE, UNVERIFIED (could not be re-checked this session), LIVE (shipped to users; only what the 2.10.6 live build is known to contain).
Weights: none assigned. Equal weights would be an arbitrary choice, so NO percentage is computed. The denominator below is a count of items, and each item has its own sub-checks. A percentage needs an agreed weighting and evidence per sub-check.
Evidence key: T = lint, unit tests and build (422/422 at 08:35). P = real pixels in a local emulator. S = a sourced official page read. L = live production check (none done; production reads are halted).

## A. App (end-user)
| # | Item | Status | Evidence / gap |
|---|---|---|---|
| A1 | Review the whole app: fonts, buttons, functions, order | PARTIAL | Many screens pixel-checked (services, schools, abroad, family, transit viewer). Not every screen. No React render test harness. |
| A2 | Fix Quran radio, expense calculator | UNVERIFIED | Done in earlier sessions (v2.7+ changelog); not re-checked now. Android audio needs a device. |
| A3 | Boycott / product guide: more data, logos, sourced labels | PARTIAL | Reference and identity are separated. Egypt product search is not complete. No logos by rule. Barcode search: the user reported "not in our data" is the right wording; coverage is small. |
| A4 | Egypt data: services and papers, sourced and dated | PARTIAL | Some agency rows source-checked. Many rows remain legacy-flagged (list in the stall-guard coverage list). |
| A5 | Abroad/Travel: Saudi visas first, then other countries (steps, papers, places, tests, costs) | PARTIAL | Saudi work, UAE types and costs corrected with dates. Saudi VAT, insurance, totals, exam price and umrah fees unconfirmed. Turkey rules and fee unchecked. Other countries incomplete. |
| A6 | Trains: extract all rail data, replace wrong with right, same for Super Jet and other transport | PARTIAL | ENR samples for 3 routes only (all cross-checked once). Super Jet is a dated sample only. The full official extraction is not done. |
| A7 | Metro map: fullscreen, good controls, high quality | PARTIAL | Fullscreen, pinch, pan, double-tap and buttons verified with synthetic touch only (P). Image is 685x1024 low-res. No newer high-res source found (the operator PDF is older). Real-device touch not tested. |
| A8 | Vaccination by age with mandatory and optional together, no weekdays | PARTIAL | Layout done (P). Optional timings and doses are withheld as "awaiting verification"; the official VACSERA / ministry sources are not read. |
| A9 | Schools data (Egypt Schools site and others) | PARTIAL | Reference-only. Phones, coordinates and addresses are not verified. |
| A10 | Notification sound, about 1 second, better options | PARTIAL | 6 bundled tones, 0.70 to 1.88 s (ffprobe, 09:41); tones 1 and 2 are about 1.1 to 1.2 s. Android channel playback needs a device. No new tone created. |
| A11 | Badge / rank animation (glow, not a rotating circle) | UNVERIFIED | Not touched this session. |
| A12 | Floating R behavior | PARTIAL | Checked in the states tested (P) on schools and services only. |
| A13 | Real-device checks (upgrade, notifications, camera, audio, widgets) | NOT-DONE | Needs an Android device. |

## B. Dashboard (admin)
| # | Item | Status | Evidence / gap |
|---|---|---|---|
| B1 | Re-audit every section: order, broken flows, unclear screens | NOT-DONE | Sections exist (about 40 tabs). I have not audited them one by one. |
| B2 | Edit all app data from the dashboard | NOT-DONE (major gap) | variants, visaGuides, embassyChecks, abroad, schools guide, places, ENR/Super Jet samples, boycottBrandReference and family vaccines have no live edit path. A validation and merge module exists but is not wired. |
| B3 | User profiles, user search, chat with users | PARTIAL / UNVERIFIED | AdminUsers search covers name, username, email, uid and device. The profile view and the chat flow need a review. No test of the flows. |
| B4 | Analytics truthfulness (registered vs active now, metric definitions) | PARTIAL / UNVERIFIED | activeUsers (30 days) and "online in the last 3 min" exist in code. Not checked against real data. Each metric's definition and source label is unreviewed. |
| B5 | Community history: deleted posts and comments visible to admins | PARTIAL | Covered by tests/v2_10_6_deleted_content.test.mjs (passing, T). Not seen in pixels or live. |
| B6 | Export family data and medication schedule in Excel/CSV, not JSON | PARTIAL | customerExport and xlsx_export tests pass (T). Not opened in a spreadsheet app. |
| B7 | Rewards / points for useful contributions | PARTIAL | Proposal-only by rule. No entitlement changes. |

## C. Website
| # | Item | Status | Evidence / gap |
|---|---|---|---|
| C1 | Website review and polish, trustworthy intro site | PARTIAL / UNVERIFIED | Static copy has no edit path (see B2). A full visual review is not done this session. |

## D. Social / identity / email
| # | Item | Status | Evidence / gap |
|---|---|---|---|
| D1 | Social accounts, posts, groups, avatars | separate outcome | Not covered by this application-test snapshot. |
| D2 | Professional email name search | separate outcome | Not covered by this application-test snapshot. |

## E. Release
| # | Item | Status | Evidence / gap |
|---|---|---|---|
| E1 | One final version, one commit, one push, no repeated updates | NOT-DONE by design | Publication held until the accumulated work is ready. Historical state at 08:45: local 2.10.7, live 2.10.6. |
| E2 | Free-only, 12 API functions, config / signer / package / update channel intact | DONE-LOCAL | Enforced by tests (T). |

## Counts (items, not weights)
Sections A-C: 21 items. DONE-LOCAL 0. PARTIAL 16 (A1, A3-A10, A12, B3-B7, C1). UNVERIFIED 2 (A2, A11). NOT-DONE 3 (A13, B1, B2). E2 is a release constraint and is not counted.
A12 is PARTIAL: its only evidence is the floating R checked on schools and services (P); other screens and real devices are not checked. The earlier count line that called it DONE-LOCAL was wrong.
Method score (done=1, partial=0.5, unverified or not done=0): 8 / 21 = 38%. A status method only, not effort or whole-product progress, and not an implementation delta.
No item is LIVE-verified by me. "Done in an earlier session" means the changelog says so.

## Next to move the denominator (my order)
1. Wire dashboard editing for the content kinds in B2 (validation module first, Firestore path needs the publish-path decision A/B).
2. Audit B1/B3/B4 with a synthetic local dashboard and a list of broken flows.
3. Read the official vaccine and visa sources (A8, A5).
