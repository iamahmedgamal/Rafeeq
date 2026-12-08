# Local checkpoint r43, logos and product identities

Unpublished continuation of r42, 22 November 2026. Published r35 remains unchanged. No intermediate push, deploy, production import or live-content deletion. Version/build remain 2.10.7/299 pending the final accumulated release. Broad-scope accepted score stays 11/21.

## Artwork

Reference-company artwork coverage is now **51/56**. This is the 56-card reference section, not all imported brand strings.

- Existing 23 Simple Icons and four Commons source records remain.
- Added 24 first-party identification assets, with original/display hashes, source URLs, retrieval date, rights caveats and display transformations in `public/brand-logos/FIRST_PARTY_SOURCES.json`.
- First-party provenance is not a separate reuse license. The app does not label these assets CC0 or imply endorsement.
- White variants have explicit dark backgrounds. Cadbury's pale gold has a purple background. Hardee's is a full white wordmark and star, not star-only, and is now visible on dark.
- PNG transforms crop only outer transparent/white padding with a margin. Colors and artwork geometry are not changed.
- The delivered L'Oréal SVG was fully transparent because its glyphs inherited `fill=none` without the website CSS. The live official page `https://www.loreal.com/en/` supplied computed white fills. Making those exact fills explicit produced a standalone image; every path is identical to the source header. This is documented, not an invented recoloring.
- Remaining: Pizza Hut, Marlboro and Chipsy have no accepted source asset. Zest and Americana artwork are held because the generic historical app references were not firmly matched to the delivered soap/Foods identities. No Lay's substitution for Chipsy.

Actual UI checks decoded all 24 added assets, including 320px and 390px company-card layouts without document overflow. The light/white/faint variants were checked in the real company cards and in a contact sheet using the real BrandMark component. L'Oréal was visually inspected after repair. Unknown company verdicts remain gray and distinct from supported red boycott labels.

## Product identities

The input delta contained 1,322 records. **1,314** were accepted; eight single-letter/digit-only labels without a brand were held. The extract now contains:

- **2,224** unique checksum-valid GTINs: original 910 plus 1,314 additions.
- All 2,224 have unknown boycott status. No ownership, manufacture, origin, campaign or alternative-product judgement was added.
- **825 distinct nonblank brand strings**, not 825 verified companies; **830 rows without a brand**.
- No normalized GTIN overlap with the existing curated seed or within the delta.
- Source product codes match the stored GTIN after normalization. Every accepted row passes the existing product normalizer.
- Source and downloadable JSON copies are byte-identical.

The selection used the Open Food Facts API Egypt filter. The reduced record fields do not retain country tags, and each row's Egypt tag, manufacturing origin and current shelf availability were not independently verified. This is disclosed in the visible data notice, ODbL/DbCL notice and `public/open-data/EXTRACTION_2026_11_22.json`. No whole-market completeness percentage is claimed.

Actual directory UI checks found distinct new English, Arabic and blank-brand records by barcode, preserved unknown status and source links, and found the new Arabic record by its name. Imported names/aliases are source data, not inferred translations or corporate relationships. Product photos were not added.

## Evidence and validation

- `harness-local/company-newlogos-proof.cjs`: real company cards, contrast, decode and contact sheet.
- `harness-local/expanded-products-proof.cjs`: real directory barcode/name lookups and visible selection caveat.
- Existing company alias/status/source proof still applies; unknown never becomes a green/no-boycott judgement.
- Latest complete suite: 563/563, lint and production build pass. The expanded database remains a lazy chunk; compressed production size is about 82 kB, not added to the initial application chunk.
- Firebase config, rules, signing/update identity, 12 API files and free-plan boundaries are preserved.

Community/metro/scroll work from r42 remains included. There is no physical-phone validation and no claim that every reported random freeze is solved.

## Static asset footprint

The 51 logo image files total 634,159 raw bytes. The whole logo directory, including source/license metadata, totals 667,378 bytes. Image sources are same-app static paths, lazy-loaded by BrandMark, not Firebase uploads or runtime hotlinks to brand sites. They enter the static site and Capacitor application bundle at publication. Web delivery still consumes hosting requests and data transfer; no account-specific plan balance or zero-usage guarantee is claimed.
