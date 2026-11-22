# Local r44, company and product expansion

22 November 2026. Unpublished continuation of r43, following the request for more products and companies with logos. No push, deploy, production import or version/build change.

## Accepted additions

- Twelve company identity cards with reviewed first-party artwork: Juhayna, Domty, Abu Auf, Rich Bake, Corona chocolate, Obour Land, Edita, Lamar, Beyti, Bisco Misr, Spiro Spathis and V7. All twelve remain unknown boycott status. Total reference section: 68 cards, 63 with reviewed artwork. The older five artwork/identity gaps remain held.
- Identity sources have their own tier and explanation. They are not called an old press report, a campaign source or a no-boycott verdict. Existing supported BDS campaign distinctions are preserved.
- Corona chocolate is explicit in the card, Arabic alias and details. Bare Corona product labels are not automatically assigned to this company. Corporate relatives and product lines are not spelling aliases.
- Bisco Misr uses the corporate heart mark, not Datto/Marie/other product-line artwork. No stale Kellanova ownership is imported. Beyti's complete official Almarai lockup is preserved. Edita's artwork is labeled as the 30-year anniversary variant. V7 uses the available small source without upscaling.
- All 25 incoming asset sizes/hashes matched the research manifest. Only twelve selected images are bundled. Display transformations, original/display hashes, identity URLs and rights caveats are recorded in `public/brand-logos/COMPANY_IDENTITY_SOURCES.json` and `src/data/brandLogosCompanies.js`. First-party provenance is not a separate reuse license.
- Prepared-image encoding was checked losslessly on white and black. Cropping removes empty padding; larger images are resized proportionally. The twelve selected images total 343,820 bytes. All 63 logo images total 977,979 bytes, about 0.98 MB. They remain static bundled app/site assets, not Firebase uploads or runtime hotlinks. Web hosting transfer/requests are not zero.

## Product identities

Accepted 716 of 721 candidates after independent checks against the retained raw index records. Five held: three numeric/initial-only labels and two product-source URL codes with unsupported lengths. Missing barcode digits are not inferred.

The combined extract is 2,940 unique checksum-valid GTINs, all unknown boycott status. It contains 996 distinct nonblank raw brand strings, not verified companies, and 1,191 blank-brand rows. Original rows are preserved semantically. Source and downloadable JSON are byte-identical. No photographs, ownership, origin, manufacture, campaign judgments or inferred alternatives were added.

Each of the 716 additions matched a named raw record with `en:egypt`; tags and source modification times are retained in the record's evidence. These are contributor-maintained sales-country tags, not proof of manufacture, current availability or full market coverage. The older 2,224 rows retain their earlier selection limitations. Search-a-licious and the world API have different coverage; no exact missing-market count is claimed. Raw response archives are not included in the app.

The helper's blanket food category was not retained. Only seven additions have a coarse category supported by source tags; 709 have no category assigned. Their generic icon does not imply a product classification. Raw row IDs and unknown-status flags are retained for the existing directory contract.

## Validation

- Full unit suite, lint and production build run after integration. Exact final counts are recorded in the checkpoint report.
- Actual directory UI found new English, Arabic and blank-brand products by barcode, found the Arabic name, kept unknown status and source links, and showed the selection caveat.
- Actual company UI decoded all twelve images, found Arabic/English names, displayed unknown status and the identity-only explanation, and did not falsely attribute the source to old press.
- The twelve-company contact sheet, Corona disambiguation card and Arabic product result were visually inspected. The complete Beyti lockup is preserved.
- The product database stays lazy-loaded. Build warning for its raw chunk size is retained, not hidden; gzip is 113.04 kB. No new third-party storage service or account change.

All r42/r43 work remains included. The twelve APIs and Firebase/rules/config/signing/update identity remain unchanged. No physical-phone validation. Broader random freezes and the accepted broad-scope score of 11/21 remain unchanged. The review closeout remains 17:55 Cairo.
