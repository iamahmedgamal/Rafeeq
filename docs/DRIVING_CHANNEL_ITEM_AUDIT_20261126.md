# Driving and vehicle licence item audit, 26 November 2026

## Scope and result

Checked the current four service records and eight nonredirect case records: first private, professional, motorcycle, lost, damaged, private renewal, professional renewal and long-expired renewal, plus the shared replacement service and vehicle-renewal service. One existing redirect leads to the renewal service. This is an item/field audit of this family, not all 47 government services or the whole app.

Two operational corrections and one missing condition are supported by directly applicable public Traffic terms: vehicle-delivery electronic-sticker exclusion; online loss declaration versus electronic-unit police memo; and valid licence/not permit for damaged as well as lost. No request, sign-in, production record read/write or payment was made.

Only the two replacement cases and their shared service, and the vehicle-renewal service are changed. First/private/professional/motorcycle/renewal checklists retain their unresolved status. Current page availability is not evidence of recent legal consolidation or successful execution.

## Field ledger

| Record/case | Finding | Action and residual uncertainty |
|---|---|---|
| lost-driving-license | Existing shared docs align with Traffic online lost/damaged pages. Existing text did not resolve police memo by channel and treated damaged terms as having no conditions. | Updated to valid licence/not permit for both. Online owner declaration replaces police memo, but electronic-unit appointment explicitly requires police-issued memo and developed driving licence. Fees, delivery, duration, individual eligibility and ordinary-unit requirements unresolved. |
| driving/lost | Digital Egypt note alone did not establish police-report requirement. Direct Traffic online terms give affirmative declaration rule. | Added precise online rule and different in-person electronic-unit rule; no universal waiver. Existing ID and clearance docs retained. |
| driving/damaged | Existing wording said no conditions according to Digital Egypt. Traffic online terms require valid licence/not permit. | Replaced with that channel's condition, retained damaged original, valid ID and clearance docs, added electronic-unit developed-licence restriction. Unknown money/delivery/time retained. |
| car-license-renewal | Docs, under2030cc/private-or-motorcycle and payment requirements supported. Missing sticker was omitted from delivery restrictions. | Added all three delivery exclusions: required inspection, sale ban, no electronic sticker. Explicitly does not convert delivery restriction into renewal ineligibility. No fee/time promise or technical-inspection checklist certification. |
| driving | First-private record has limited September30 one-window announcement evidence, not full current checklist. | Not recertified or changed. General Traffic law/regulation and Ministry of Defence FAQ support broad eligibility/testing/medical concepts, but hosted legal text lacks a visible consolidation date and Defence operational checklist serves its own channel. |
| driving/private | Military-service document and checklist completeness remain unsupported by directly applicable current operational page. | Retain legacy/unverified warning, not certify from broadly similar law or Defence beneficiary-specific list. |
| driving/pro | Prior private licence for an unspecified period is not established by the general legal page. Published Traffic text distinguishes third degree from second/first upgrades, with3-year prior professional degree for the latter. | No general private-licence prerequisite promoted as verified. Degree-specific current operational list remains unresolved. Existing explicit unverified warning retained; not treating absence from a hosted statute as proof the requirement never exists. |
| driving/bike | General law/regulation names motorcycle/private licence, age/education/medical/test concepts. | Current complete local operational checklist not established. Existing unverified warning retained. |
| driving-renew | Cairo dated May4,2026 item republishes Ahram and includes a fee section labelled2025. Undated Alexandria renewal page specifies3 photos versus Cairo4. Defence own unit says1 and model56, unlike model256 elsewhere. | Do not average or pick a count. Existing shared record remains unverified; no fee or current nationwide checklist certification. |
| driving-renew/private | ID/medical/clearance broadly supported, complete documents and photo count inconsistent between channels. | No recertification. Existing warning retained. |
| driving-renew/pro | Hosted regulation has professional-specific criminal-record/employer/union provisions. Operational page/current consolidation not established. | No automatic replacement of case from an old legal page, no recertification. |
| driving-renew/expired | Hosted legal text has renewal window and conditions, but does not establish every long-expired case's operational treatment. | No fine or compulsory retest invented. Existing unverified warning retained. |

## Sources read

All below read26 November2026. Public pages did not show a current revision date unless stated.

- Traffic, vehicle-renewal online terms: https://traffic.moi.gov.eg/Arabic/Pages/terms-vehicleslicense-renewal.aspx . Supports docs, under2030cc, dues, delivery restrictions and shipment tracking. Does not supply amount/duration.
- Traffic, lost-driving-licence online terms: https://traffic.moi.gov.eg/Arabic/Pages/terms-drivinglicense-replacement-of-lost.aspx . Supports declaration in lieu of police memo, current licence/not permit, clearance and ID.
- Traffic, damaged-driving-licence online terms: https://traffic.moi.gov.eg/Arabic/Pages/terms-drivinglicense-replacement-of-damaged.aspx . Supports current licence/not permit and three docs. Exact link recovered from Traffic homepage, not guessed.
- Traffic, electronic-unit appointment terms: https://traffic.moi.gov.eg/Arabic/Pages/terms-appointment-booking.aspx . Requires police memo for lost replacement and developed driving licence with national ID; this is a different channel from online replacement. Branch list not imported or independently certified.
- Traffic official service index: https://traffic.moi.gov.eg/Arabic/OurServices/Pages/default.aspx . Used to recover hosted law/regulation paths, not as proof all source text is current law.
- Traffic hosted law: https://traffic.moi.gov.eg/Arabic/OurServices/InfoServices/TrafficLaw/Pages/driving-licenses-for-rapid-transport-vehicles.aspx . Distinct licence types and eligibility, but no visible legal consolidation date. Not used to certify a2026 operational checklist.
- Traffic hosted regulation: https://traffic.moi.gov.eg/Arabic/OurServices/InfoServices/InteriorMinisterDecision/Pages/Licenses-driving-rapid-transport-vehicles.aspx . Articles248 onward outline documents/medical/testing/renewal and degree-specific conditions. Contains historic fees and old wording; no current whole-rule assertion or fee import.
- Alexandria government renewal guide: http://www.alexandria.gov.eg/services/traffic5/traffic_services/license11.html . Undated,3 photos, ID, two medical certificates and clearance, fee unspecified. Conflicts with other channels, not chosen as nationwide current photo count.
- Cairo government May4,2026 news: https://www.cairo.gov.eg/ar/news/2026/90272df1251b49c09d74bd99b9f0fa00 . Republishes Ahram,4 photos and model256 but fee section explicitly2025. Secondary operational evidence, not uniform tariff.
- Ministry of Defence Military Police service page: https://www.mod.gov.eg/modwebsite/ServiceDetailsAr.aspx?id=12 . General FAQ versus Armed Forces unit operational checklist must be distinguished; latter requires beneficiary-specific cards, different model/photos. Not transplanted into civilian app records.
- Government service directory first-private/motorcycle listing: https://psm.gov.eg/Services/381 . Requires governorate/area selection; listing alone does not reveal a complete checklist.
- Khadamat Misr damaged replacement: https://www.khadamatmisr.gov.eg/node/45 and vehicle renewal without inspection: https://www.khadamatmisr.gov.eg/node/44 . Sparse channel-specific docs, not enough to override fuller Traffic conditions.

Official sources were preferred for procedure. Independent user/forum sources would not settle a legal requirement, so none were used to certify fields. Press excerpts were discovery leads only where their page was not separately read. No operator contact or permission request.

## Tests and limits

1202/1202 regular tests, lint and web build pass. Existing >900kB chunk warning remains. Three new regression tests assert channel distinction, all delivery exclusions, preserved unknown money and no recertification of untouched legacy cases.

Actual extracted Services component with isolated ref/published-config/Places providers:320px lost-to-damaged case switch and vehicle-renewal rendering passed. Images inspected: driving-lost-channels-320.png, driving-damaged-condition-320.png, vehicle-delivery-exclusions-320.png. Long guidance wraps and normal scrolling reaches source text and actions. This is actual component text/layout proof, not a full Auth/cloud/provider application test.

Reproduce: `node harness-local/government-triage-build.mjs` then `node harness-local/driving-channel-proof.cjs`. The existing build harness extracts Services from App.jsx and replaces external providers with local stubs. No production fixtures or credentials added.

Shared replacement loss declaration is explicitly lost-only. Both changed service office fields point to the verified Traffic channel and preserve unresolved ordinary-unit or case-specific inspection scope. The duplicate vehicle-inspection-renew record already has all three delivery exclusions; no change to it was needed.

Candidate source files: src/data/services.js, src/data/variants.js; evidence: tests/drivingChannelAudit.test.mjs, harness-local/driving-channel-proof.cjs and this report. No editor, API, rules, config, policy, entitlement, private record or native file changes. Frozen overall21-row score unchanged. Not yet staged or published.
