# Local r45, narrower product identity acceptance

22 November 2026. This supersedes r44's latest product acceptance count. No publication, push, deploy or production data mutation. Company artwork and the earlier community/metro/scroll work are unchanged.

## Bounded review

The r44 raw-record/checksum checks established 716 technical matches, not uniformly useful product labels or independently verified SKUs. A review of the example led to a narrower semantic pass on this latest batch only.

The Arabic source field for GTIN 06223007945332 is معمول (maamoul), not محمول. It is a generic food type without brand, quantity or category. It is now held without inventing a more specific name. The unbranded MAYBELLNE example is held too.

For this batch the conservative floor is a meaningful source product name plus a nonblank, non-placeholder source brand field. Blank brands are not inferred from the code or the name. Some held missing-brand rows may be useful after closer review; a hold is not a declaration that the record is false. Corrupted, placeholder and unusably ambiguous name/brand fields are held rather than corrected speculatively.

Of 721 candidates:

- 347 are accepted.
- 361 are held because the source brand field is absent.
- Eight are held for corrupted/placeholder/unusably ambiguous name-brand fields.
- Five earlier technical/weak-name holds remain.
- Accepted plus all 374 holds equals 721.

The earlier 2,224 rows are semantically unchanged and were not newly semantically audited. Their 830 blank-brand rows remain. This narrower latest-batch acceptance floor must not be represented as an audit of all older records.

## Current extract

2,571 unique checksum-valid GTINs. All imported verdicts remain unknown. There are 988 distinct nonblank raw brand strings, not 988 verified companies. Source and downloadable JSON are byte-identical.

Every one of the 347 new accepted rows retains a matched named raw source hit with contributor-maintained en:egypt sales-country tags. This does not prove manufacturing origin, current stock, a physical label or complete SKU identity. Only one new coarse category is supported by retained source tags; 346 categories are left unspecified. There is no added product photograph, origin, ownership, manufacture, campaign judgment or inferred alternative.

Metadata and complete hold codes/reasons are in `public/open-data/EXTRACTION_SEARCHALICIOUS_2026_11_22.json`. The database remains ODbL/DbCL with its notice. Raw response archives are not bundled into the app.

## Validation and scope

- 570/570 tests, lint and production build pass.
- Fresh actual UI checks cover Montana Frozen Bamya, زعتر محوج ويلز 10جم with source brand weal's, and the named OGX 100ml item. Barcode lookup, Arabic-name search, source links and unknown verdicts pass. The new Arabic result was visually inspected.
- Current reproduction is `harness-local/expanded-products-r45-proof.cjs`; r44 files are historical evidence for the superseded technical checkpoint.
- The database stays lazy-loaded: 1,055.34 kB raw, 98.03 kB gzip. The raw chunk warning remains visible and was not hidden by changing the limit.
- The twelve newly added source-backed company cards remain unknown status. Reference section: 68 cards, 63 accepted logos, 977,979 image bytes. Artwork rights and held identity gaps remain unchanged from r44.
- Twelve APIs and critical Firebase/rules/config/signing/update identity are unchanged. No physical-phone validation, no claim that all broader random freezes are solved. Accepted broad-scope score remains 11/21. The review closeout remains 17:55 Cairo.
