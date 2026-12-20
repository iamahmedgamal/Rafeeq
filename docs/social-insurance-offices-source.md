# Social insurance: the authority's own office map (20 Dec 2026)

`https://www.nosi.gov.eg/ar/Services/Pages/Offices/Offices.aspx` («مكاتب الهيئة») is a
map page. The page itself carries no list; the list arrives from SharePoint web methods
on the same domain, and every office comes back with **an address and a published
Latitude/Longitude**.

## The endpoint

`POST https://www.nosi.gov.eg/_layouts/15/NOSI.Portal.Branding/WebMethods.aspx/<method>`
with `Content-Type: application/json` and a body of
`{siteURL, subsiteURL:"ar/Services", ListName, viewName}`:

| Method | Extra field | Returns |
|---|---|---|
| `GetGovernorate` | `ListName:"governorate"` | 34 governorate rows |
| `GetArea` | `governorateId` | the areas/centres of a governorate |
| `GetOffice` | `areaId` | the offices of an area |

A call needs a cookie jar warmed by one GET of the page first; without it SharePoint
answers «Value cannot be null. Parameter name: source».

## What came back (20 Dec 2026)

**34 governorates · 450 areas · 572 offices**, every one with `Address`, `Latitude`,
`Longitude`. 191 of the 450 areas return `[]` — the authority has no office there, which
is why they are empty rather than missing.

## Matching

**571 of the 575 insurance rows** matched an office in the same governorate by name,
after removing the app's prefix `مكتب التأمينات الاجتماعية - ` (`جنوب القاهره - قطاع
حكومي` = the API's office of the same name). All 571 carry `q:'exact'`, `c:'official'`,
the page URL as `src`, and the authority's own office name as `nid`.

Four rows stay without a point:

- three South Sinai rows whose names are generic (`التأمينات الإجتماعية`,
  `التأمين الصحى`, `التأمينات والمعاشات`) and match no single office;
- `مكتب الفتح` in Asyut, which the API does not carry under that name.

## What this changes

The gap file drops from **5,037 to 4,466** rows — the first fall, because these are
points, not addresses. Nothing was geocoded: the numbers are the authority's.
