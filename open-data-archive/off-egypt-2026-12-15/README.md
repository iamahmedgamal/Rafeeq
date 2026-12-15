# Open Food Facts Egypt extract, 2026-12-15

Data file for the product barcode scanner. Built from the full Open Food Facts dump, not from live API calls.
This branch is preparation only: nothing here is wired into the app, no Firestore write has been made, and nothing is published.

## Files

- `products-off-egypt.json` — the extract, one object per product, `id` = `gtin` = the 14-digit GTIN.
- `stats.json` — every number below, plus the full brand and category tallies.
- `load-firestore.mjs` — loader. Dry run by default; the owner runs it with a service account.

## Source

- File: `https://static.openfoodfacts.org/data/openfoodfacts-products.jsonl.gz`
- Dump last modified: 2026-12-15 05:44 UTC
- Dump size: 14098062586 bytes
- Dump sha256: `0767af659aed3292cb498a3b57bdf5fde6e94037fe302e169055daa434d1eac6`
- Downloaded: 2026-12-15 (Africa/Cairo)

## Method

1. Read the dump line by line, then keep a product only when its `countries_tags` contains `en:egypt` (or `countries_en` says Egypt). The barcode prefix 622 is not used as evidence, and a loose text match is not enough.
2. Kept 5798 lines that mention Egypt; 900 of them had no Egyptian country tag and were dropped, leaving 4898 Egyptian products.
3. Dropped a product when the barcode fails the GS1 check digit (same rule as the app's `productBarcode()`), when it has no usable name, or when it has no brand.
4. Normalised brand spellings (accents, case, punctuation) and picked one display spelling per brand; the most common spelling in the extract wins.
5. Removed duplicates: first by GTIN, keeping the most complete record, then by brand + name.

## Numbers

- Products in the file: **2405**
- Distinct brands: 1059
- With an image URL: 924
- With an Arabic name: 226
- With an owner or brand owner: 23

Dropped:

- 900: no en:egypt country tag (the line matched only because "Egypt" appeared somewhere else in the record)
- 55: barcode fails the GS1 check digit
- 853: no usable name
- 1535: no brand
- 0: duplicate GTIN (kept the more complete record)
- 95: duplicate brand + name

Categories: (none) 1857, food 370, drinks 168, personal 9, cleaning 1

Top 10 brands:

| # | brand | products |
|---|---|---|
| 1 | Juhayna | 64 |
| 2 | Abu Auf | 41 |
| 3 | Nestlé | 35 |
| 4 | Zero | 33 |
| 5 | Lychee | 33 |
| 6 | Rich Bake | 29 |
| 7 | Almarai | 25 |
| 8 | Cadbury | 25 |
| 9 | Heinz | 23 |
| 10 | Organic Nation | 22 |

## Coverage against the old archive extract

`open-data-archive/egypt-products-open-food-facts.json` holds 2562 unique GTINs (built from API queries in November 2026).
- In both files: 1627
- Only in the old file: 935
- Only in the new file: 778

The old file's rows that the new extract does not carry are listed GTINs only; nothing was removed from the old file.

## Fields

App schema (the fields `normalizeProduct()` reads): `id`, `gtin`, `name`, `nameEn`, `brand`, `source`, `verifiedAt`, `classification` (`unknown` for every row), `category`, `imageUrl`.

Extra fields kept for boycott research, ignored by the app: `offCategories`, `offLabels`, `offOwner`, `offBrandOwner`, `offOrigins`, `offManufacturingPlaces`, `offQuantity`, `offScans`.

## Loading into Firestore

```
node open-data-archive/off-egypt-2026-12-15/load-firestore.mjs --sa key.json            # dry run
node open-data-archive/off-egypt-2026-12-15/load-firestore.mjs --sa key.json --confirm  # create missing docs
```

Existing docs are never touched unless `--overwrite` is passed, so reviewed products keep their verdicts and evidence.

## Licence

Contains information from Open Food Facts (https://world.openfoodfacts.org), made available under the Open Database License (ODbL) 1.0: https://opendatacommons.org/licenses/odbl/1-0/
Individual contents are under the Database Contents License (DbCL) 1.0. Product images are served by Open Food Facts under CC BY-SA; only the image URLs are stored here.
This extract is offered under the ODbL. Keep this notice with any copy.

The About page carries the line «بيانات المنتجات من Open Food Facts — ODbL».

## What this file does not say

- `classification: "unknown"` is not a verdict. No product here is marked boycotted or safe; the brand verdict path still decides that.
- `countries_tags` is contributor-maintained sales-country data, not proof of manufacture or of what is on the Egyptian shelf today.
- Names, brands and barcodes are source-contributed identity data, not physical label verification.
