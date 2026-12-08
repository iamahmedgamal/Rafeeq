# Private Travel preparation revision r81

November 23, 2026. Not deployed. r74 delivered review APK remains unchanged.

## Changed
- Travel has three clearly visible panels: visa preparation, Egyptian diplomatic missions, currency. Visas open first. Currency data/fallback meaning is unchanged. No new API entrypoint.
- Visa country and type use labeled native selects. Full selected country/type is repeated in a wrapping companion so long selections stay readable at 320px.
- Source items remain intact. Explicit stable country/type/item identities separate non-document conditions, unknown-list warnings, and repeated UAE bank-balance condition from the checklist. Not inferred from text fragments.
- Checklist is temporary in-memory preparation state. It is not uploaded and stores no documents. Changes of country/type reset it. It is not evidence of acceptance or completeness.
- Egyptian passport issuer/directory and Egyptian birth/marriage-record agency attach only to exact reviewed identities. r83 splits explicitly reviewed passport/photo, Umrah passport/insurance/vaccine-certificate, and Turkish-work passport/form/employer-letter rows into individual checklist entries while preserving parent source identity. Unknown items remain unassigned. No nearest-office guessing or map pins.
- Searchable embassy dropdown replaces the obsolete rail. All20identities retained. Search/listbox/selected panel, arrow/Home/End/Enter/Escape, focus return, pointer-outside close, internal touch scroll and no-results preservation were tested.
- Family role/member/QA-age choices, product category filters and community-transit quick choices wrap. Image strips, data tables and Quran fixed-reader controls were not blindly converted.
- r82follow-up moves the assistant entry to the shared app header, avoiding covering page text and selectors while keeping the assistant available. Shared Back/modal/scroll recovery tests passed after relocation.
- Embassy prayer request is lazy to its panel and aborted on switch, so changing panels cannot resolve stale prayer results.

## Issuer evidence read November23
- https://www.moi.gov.eg/passports/home/getpassport/ : Egyptian passport issuer in Egypt and consulates abroad, geographic jurisdiction. Fees on this page were not imported.
- https://moi.gov.eg/passports/home/index : official branch directory. Contains overlapping jurisdiction descriptions, so the app links the directory and does not choose a branch or map coordinate.
- https://psm.gov.eg/providers/1/services : civil-status birth/marriage services.
- https://cso.moi.gov.eg/smartrecords : supporting civil-record issuance scope. Not used for a branch/location claim.
- https://cso.moi.gov.eg/questions : supporting scope, visibly old historical statements. No fees/timings/age claims imported.

## Limits
Office/location coverage is partial. Existing source dates/unknowns stay visible. This revision does not renew every country requirement, resolve clinical material, prove live currency availability, or complete an all-section design review. Existing r79editor and r78variant logistics work remains included. Free-only12entrypoint limit and app/Firebase/signing identities preserved.
