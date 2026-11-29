# Open Food Facts extract (Egypt)

Availability: the extract ships inside the Rafeeq app. The standalone JSON files (`egypt-products-open-food-facts.json` and the two `EXTRACTION_*.json` summaries) are kept in the project repository under `open-data-archive/` and are no longer served by the website. The licence terms below are unchanged.

`egypt-products-open-food-facts.json` (identical copy in `src/data/productsOpenFoodFacts.json`) is a
Derived Database built from Open Food Facts product records for Egypt.

- Source: Open Food Facts API v2 search and search-a-licious. The original 910 identities were fetched on 2026-11-21; 1,314 were accepted from an Egypt-filtered world API selection on 2026-11-22, with eight weak identities held. A later 347 were accepted after technical and semantic checks of 721 search-a-licious candidates. Another 374 are held for review, not declared false: 361 missing source brands, eight corrupted/placeholder/opaque identities and five technical/weak-name holds. Current total: 2,571 unique checksum-valid GTINs. Earlier sister-database rows retain their source URLs and ODbL/DbCL terms.
- Contains information from Open Food Facts (https://world.openfoodfacts.org), which is made available
  under the Open Database License (ODbL) 1.0: https://opendatacommons.org/licenses/odbl/1-0/
- Individual contents of the database are under the Database Contents Licence:
  https://opendatacommons.org/licenses/dbcl/1-0/
- This extract is therefore offered under the ODbL 1.0 (share-alike). Anyone may copy, adapt and
  redistribute it under the same licence while keeping this notice.
- Fields kept: product name, brand, barcode, an available coarse category (food, drinks, personal care or other; missing categories are not guessed) and the product URL.
  Fields added by Rafeeq: classification "unknown", the retrieval date, and no campaign label.
- Product photos and nutrition data are NOT included (their licences differ).
- "Unknown" means unreviewed. It does not mean a product is safe, ethical or free of any boycott list.
- The rest of Rafeeq's source code is not covered by this licence.

This notice is a good-faith statement, not legal advice.

## Selection and verification limits

The earlier 1,314-row addition was selected with the API Egypt filter, not by assuming that barcode prefix 622 proves Egyptian origin. Per-record country tags were not retained and were not independently verified for every row. Country of manufacture, current shelf availability and complete Egyptian market coverage are not established by this extract. The name/brand/barcode are source-contributed identity data, not independent physical-label verification. All boycott classifications remain unknown.

The extraction summary is available in `EXTRACTION_2026_11_22.json`. ODbL share-alike and DbCL attribution apply to the combined downloadable JSON as before. No product photographs were added.

The later 347-row addition independently matched retained named raw records with contributor-maintained `en:egypt` sales-country tags. This is recorded source evidence, not confirmation of manufacturing origin or present shelf availability. Missing product categories are not guessed. See `EXTRACTION_SEARCHALICIOUS_2026_11_22.json`. The two source indexes have different coverage; no exact missing-market count is claimed.

## Latest batch quality floor
The latest 347 accepted additions have a meaningful source name and a nonblank, non-placeholder source brand field. This is a conservative review floor, not independent physical-label verification or proof of complete SKU identity. Missing brands were held rather than inferred, even when the source name may later prove useful. The earlier 2,224 records are unchanged and were not newly semantically audited.
