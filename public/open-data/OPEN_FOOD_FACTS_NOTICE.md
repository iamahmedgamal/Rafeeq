# Open Food Facts extract (Egypt)

`egypt-products-open-food-facts.json` (identical copy in `src/data/productsOpenFoodFacts.json`) is a
Derived Database built from Open Food Facts product records for Egypt.

- Source: https://eg.openfoodfacts.org (API v2 search), fetched on 2026-11-21. Some rows come from the sister databases Open Beauty Facts (https://world.openbeautyfacts.org/data) and Open Products Facts (https://gf-en.openproductsfacts.org/data), which publish under the same ODbL 1.0 / DbCL terms; each row's source URL names its database.
- Contains information from Open Food Facts (https://world.openfoodfacts.org), which is made available
  under the Open Database License (ODbL) 1.0: https://opendatacommons.org/licenses/odbl/1-0/
- Individual contents of the database are under the Database Contents Licence:
  https://opendatacommons.org/licenses/dbcl/1-0/
- This extract is therefore offered under the ODbL 1.0 (share-alike). Anyone may copy, adapt and
  redistribute it under the same licence while keeping this notice.
- Fields kept: product name, brand, barcode, a coarse category (food or drinks) and the product URL.
  Fields added by Rafeeq: classification "unknown", the retrieval date, and no campaign label.
- Product photos and nutrition data are NOT included (their licences differ).
- "Unknown" means unreviewed. It does not mean a product is safe, ethical or free of any boycott list.
- The rest of Rafeeq's source code is not covered by this licence.

This notice is a good-faith statement, not legal advice.
