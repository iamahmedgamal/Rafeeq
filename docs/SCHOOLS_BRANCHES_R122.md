# School branch evidence r122

Private source checkpoint, 23 November 2026. A9 remains PARTIAL. Fixed21 remains 8 DONE-LOCAL, 11 PARTIAL, 2 NOT-DONE, 64.29%. No deployment, provider outreach, fees or coordinate verification.

## Integrated

The ministry's actual EJS branch table, https://ejs4students.moe.gov.eg/programs/, establishes seven existing campus addresses and replaces their generic source URLs with this branch table. Campuses: Sheikh Zayed, Hadayek October, industrial October, third-district October, Banha, New Cairo, and New Assiut. Banha's old Ramla area suffix was removed because the ministry identifies only southern first district, not Ramla. No claim to a precise map position is added. Nasr City's first/second campuses and Suez's multiple campuses remain unresolved rather than forcing a match.

The National Institutes directory https://gani.edu.eg/schools/1774532549019 explicitly identifies Alexandria's Victoria/Nasr Boys college, founded 1902. It supplies 8 El Mithaq Street, El Seyouf Bahri, Montaza First, and +201220624563. Its linked campus site had a fetch SSL error, so the available association directory is the displayed source, not a claim that the linked site was independently readable. No Maadi campus data is borrowed.

Only address/url evidence is added for EJS. Victoria receives phone/address/url evidence. Other phones, fees and coordinates retain their warnings. Existing cache merge protection is regression-tested for all seven EJS records. No identity merge or coordinate promotion.

## Verification

789 regular tests, lint and production build pass. Actual Schools component at 390x844 checked for five changed cards, plus existing CES regression. Hadayek October and Victoria screenshots inspected directly: complete readable cards, source/date evidence, retained uncertainty, map-search-only action. Additional Banha, industrial October and Assiut screenshots saved. UI rerun after Banha filter metadata correction. Source snapshots and test/build/UI logs in docs/research/schools-r122. Harness: harness-local/schools-ejs-r122-proof.cjs. Tests: tests/schoolEjsBranchesR122.test.mjs.

This is field-level progress, not full A9 closure. Many other campuses still have unreviewed contacts, annual/grade fees, and map coordinates. Campus conflicts remain explicitly excluded in prior r118-r121 research notes.
