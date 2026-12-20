# Gas: Egypt Gas customer-service centres (checked 19 Dec 2026)

The 33 gas rows in the directory are all «مركز خدمة عملاء غاز مصر - <area>», i.e. the
customer-service centres of Egypt Gas, the state distributor. The company publishes them
itself, so no third party was needed.

## Where the addresses come from

`https://egyptgas.com.eg/CustomerServices.aspx` — one page per region, selected with
`?BranchCity=<base64 region name>`. The region keys are in the page's own tabs:
`Headquarters`, `CairoGiza`, `الدلتا`, `القناة`, `الاسكندرية`, `البحر الاحمر`,
`جنوب سيناء`, `جنوب الوادي` (the last two and the Arabic ones base64-encoded in the URL).

Each centre is a heading followed by `العنوان:` / `البريد الالكترونى:` / `التليفون:`.
`https://egyptgas.com.eg/Branches.aspx` carries the two headquarters branches
(ألماظة, الوراق) that the region pages do not repeat.

Pages read, and what each returned:

| Page | Centres |
|---|---:|
| `Branches.aspx` (فروع المقر الرئيسي) | 2 |
| `BranchCity=CairoGiza` | 15 |
| `BranchCity=الدلتا` | 7 |
| `BranchCity=القناة` | 2 |
| `BranchCity=الاسكندرية` | 3 |
| `BranchCity=البحر الاحمر` | 1 |
| `BranchCity=جنوب سيناء` | 1 |
| `BranchCity=جنوب الوادي` | 0 |

**29 of the 33 rows** now carry the address the company publishes, taken verbatim —
including the site's own typos (`4 ، القاهرة القاهرةالمباني الاسكنية - سموحة`) and its
wrong governorate tags (`15 ش ماي ، القاهرة` for شبرا الخيمة). Editing them would have
meant publishing a sentence the source does not contain.

## What the site does not publish, and why the other 4 stay without an address

- **أسوان and الأقصر (جنوب الوادي):** the region page exists and loads, with the same
  header and footer as the others, but contains no centre block at all. Nothing to copy.
- **رأس شقير and ابو رديس:** both have a block, but the address field holds only the
  place name again (`رأس شقير`, `مدينة ابو رديس`). That adds nothing to the row's area,
  so it is not recorded as an address.

## Points

None. The site publishes no coordinates for the centres, and the address strings are not
geocoded — a coordinate computed from an address is exactly what the owner ruled out.
All 33 gas rows stay in the gap file with a written reason.

## Also tried

`gasmisr.com` does not resolve (network error on fetch, no HTTP answer); `egyptgas.com.eg`
is the company's live site and is what these addresses come from.
