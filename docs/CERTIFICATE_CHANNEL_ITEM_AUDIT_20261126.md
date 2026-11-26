# Birth/death certificate channel item audit, 26 November 2026

Base: PR42 merge 6ffad7a1e30d254ab2b1aa356c1073de581040ac. Six reviewed paths. No owner records, policy, native, identity, config, rules or billing changes.

## Evidence and boundaries

Fresh full public-page reads, no authenticated request or payment:

- Birth repeat: https://digital.gov.eg/categories/terms/شهادة-الميلاد , actual encoded URL retained in data. Prior mechanized printed certificate; correctly entered beneficiary and mother; applicant self or first-degree relative; no documents listed. Description explicitly offers delivery to address.
- Birth first mechanized: https://digital.gov.eg/categories/terms/اصدار-شهادة-ميلاد-مميكنة-لأول-مرة . No previous mechanized certificate; correctly entered beneficiary and mother; applicant self or first-degree relative; no documents listed. Unlike repeat, the read description does not specify delivery to address. First mechanized issuance is not newborn-event reporting.
- Death repeat: https://digital.gov.eg/categories/terms/اصدار-شهادة-وفاة-مميكنة-مطبوعة-مسبقا . Must have been printed previously; deceased and deceased mother's names triple or quadruple; first-degree relative only; no documents listed; description says delivery to address.
- Center birth first: https://www.khadamatmisr.gov.eg/node/7 . Undated published list says citizen ID.
- Center birth repeat: https://www.khadamatmisr.gov.eg/node/29 . Separate undated list says citizen ID. Neither proves newborn reporting papers, eligibility or every branch's availability.
- https://cso.moi.gov.eg/questions . Undated FAQ distinguishes data correction as in-person with supporting papers; consular birth request route; no-ID mechanized repeat. Its old-context time promises are not imported or represented as current.
- https://psm.gov.eg/Services/547 . Newborn service page requires geographic selection, no general checklist established from fetched page.
- http://www.minia.gov.eg/New_Services/Lists/List/DispForm.aspx?ID=186 . Burial permit instructions explicitly dated 27 December 2007, not current nationwide death-event proof. No old one-pound tariff or timing imported.
- https://www.elwatannews.com/news/details/8366274 . September 2026 Cairo health-directorate report reread. Existing newborn deadline/location instruction remains unchanged. This patch does not add a nationwide checklist or free-price claim from a local media report.

Only official owner channel material supports new actionable certificate claims. Media/old local/aggregate evidence supplies boundaries, not a universal event workflow. Config-a public Digital route failed, config-c rendered all three complete pages. No account access, provider contact, or application.

## Changes

Two base rows, birth copy case, death copy case: distinguish first versus repeat, online versus center list, eligibility and documented delivery scope. Remove unsupported numeric 45-50/25 fees and unsupported smart-machine generalization, retain current prices/time unknown. No no-document general exemption.

Original birth newborn case, including 15-day health-office route, unchanged. Existing late/fix identities and legacy papers/steps retained, now have explicit non-copy online/office/unknown-fee overrides to prevent inheritance of certificate route into event or correction. They remain unresolved, not audited complete.

Original death new-event identity preserved. Replace the previously explicitly unverified instruction chain (health office or registry, then cancel ID) with equally explicit unresolved event guidance. New-event access remains, certificate-copy is not substituted for it. Current reporting checklist, first-event issue sequence, ID handling and conditions remain unknown. No new service/case identities.

18 families/59 case identities unchanged. No whole-family completion. 69.05 score and Android319 unchanged.

## Validation

1220 tests pass, lint and production build pass. Existing >900kB chunk warning remains. Focused regression verifies source separation, no fee inheritance, unchanged newborn deadline, death-event preservation and delivery boundary. Actual extracted Services component at320px, isolated ref/config/Places providers, rendered birth copy, source links, repeat-only delivery warning, death event and death copy. Four screenshots inspected: no horizontal overflow, readable checklist/unknown fees/route/source warnings. This is local component proof, not authenticated end-to-end government application testing.
