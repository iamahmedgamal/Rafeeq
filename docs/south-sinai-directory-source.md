# South Sinai's own directory: the school rows (21 Dec 2026)

`https://www.southsinai.gov.eg/Directory` is the governorate's facility directory. One GET
returns the whole directory in a 3.5 MB page (2,298 entries; the Arabic is written as numeric
character references, so it has to be unescaped before parsing). Each entry carries: type ·
name · city · manager · phone · a map-marker line that is either an address or a phone
number · optional email/site · a «الخريطة الجغرافية» modal link.

Type ids, read from the page's `DirectoryTypeId` select: مدارس 1 · المستشفيات 1022 ·
الوحدات الصحية 1021 · نقاط الإسعاف 1012 · الصيدليات 1019 · معامل تحاليل 6 · مراكز غوص 5.

## Schools

**477 school entries** in the directory, and **477** app school rows under `جنوب سيناء`.
After Arabic normalisation (tashkeel, tatweel, alef/ya/ta-marbuta folding, whitespace),
**469 rows match a directory entry by name**.

| | rows |
|---|---:|
| matched and still without a coordinate | **453** |
| matched but already carrying a point (EMIS layer), left untouched | 16 |
| matched, with a village/area line published | **129** of the 453 |
| matched, with the city only (the directory publishes no more) | **324** of the 453 |
| not matched: the same name is published in two cities, so the row cannot pick one | **8** |

The 8 left out are العبور الابتدائية · محمد نجيب الابتدائية · نجيب محفوظ الابتدائية (طور سيناء and
رأس سدر each) and السلام الاعدادية (رأس سدر and سانت كاترين).

Each of the 453 takes the address **as published** (`kind: south-sinai-directory`, `src` the
directory URL). A city-only row carries «<المدينة>، جنوب سيناء» — that is the whole of what the
governorate publishes for it, and the row says so rather than inventing a street.

**Check that the parse is faithful:** for every one of the 469 matched rows the address built
here is identical, character for character after whitespace folding, to the `address` the app's
own school rows already carried from the same directory. Nothing was reformatted or improved.

## Hospitals: no addresses

The 16 hospital entries carry a phone number in the address field, and the app's South Sinai
health rows are blood banks, ambulance points and health units — not hospitals.
**No health row was filled from this directory.**

## Points

The «الخريطة الجغرافية» modal centres a Google Maps frame on the **city**, not on the school.
It was not used, so nothing here is a coordinate.
