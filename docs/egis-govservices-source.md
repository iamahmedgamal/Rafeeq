# The cabinet's own GIS service: what it publishes, and the nine points it gave (21 Dec 2026)

`https://www.egis.idsc.gov.eg/server/rest/services` is the Egyptian Cabinet's IDSC/EGIS ArcGIS
server. It is reachable over plain HTTPS and answers `f=json`, so it can be read directly.

## What is on it

`GovServices/MapServer` is a map of government facilities with **35 point layers**, each with
`Name`, `Address`, `Longitude`, `Latitude`, `StateID`, `CenterID`:

| layer | features | layer | features |
|---|---:|---|---:|
| مدارس | 4,417 | مراكز شباب | 783 |
| مستشفيات | 374 | مياه الشرب والصرف | 512 |
| مراكز إسعاف | 466 | محطات غاز | 472 |
| محطات الكهرباء | 165 | تموين | 3,726 |
| محاكم | 8 | منشآت شرطية | 8 |
| دواوين حكومية | 3 | مخابز · مساجد · كنائس · مطارات … | — |

The sector services (`الصحة_جديد`, `التعليم_العام_جديد`, `أمن_وعدالة_جديد`, …) are governorate
**indicator polygons**, not facilities, and are of no use for a row's point.

## Why only nine rows could be filled

The facility layers are a **pilot over ten governorates**: Kafr El-Sheikh, Aswan, Menoufia,
Dakahlia, Fayoum, Ismailia, Port Said, Suez, Red Sea and South Sinai. Cairo, Giza and Alexandria
are not covered (Alexandria's school points are there — 2,234 of them — but the governorate's
polygon in `محافظات/FeatureServer/0` is degenerate, so the points cannot be placed by geometry).

Matching rule, the same one used for every other layer: **the row's name and the published name
must reduce to the same set of words after Arabic normalisation and dropping abbreviations
(`م`, `م.`, `م/`), and the point must fall inside the row's governorate.** One candidate only;
two or more candidates is no match.

| rows | matched |
|---|---:|
| health (608 without a point) | 7 |
| electricity (375 without a point) | 2 |
| schools (905), water (149), gas (33), ambulance (14) | 0 |

Six of the seven health rows are **blood banks that sit inside the hospital named on the row**
(«بنك الدم - بيلا المركزي» and the hospital «م بيلا المركزي»); each of those entries carries a
`note` saying so, and the row's own address text names the same hospital. The seventh is
«مركز اورام اسوان», an exact name match.

`office-6258` «بورسعيد» was **rejected**: the name is generic and Port Said has more than one
substation, so a single published point named «بورسعيد» cannot be assigned to that row.
Four more rows had two or more candidates in the same governorate and were left alone.

## Other sources checked the same day

- **UNICEF** `gis.unicef.org … Service_mapping2_MIL1/MapServer/76` (immunization facilities):
  **37** facilities for the whole country — not usable.
- **digital.gov.eg**: «أين تجدنا» is a post-office search behind sign-in with a geo radius;
  «دليل الجهات الحكومية» lists ministries and governorates with no coordinates.
- **CAPMAS**: boundary and census maps, no facility points.
- **egyptgas.com.eg**: the branch page renders a Google map, but the markers arrive through an
  ASP.NET postback per governorate; a direct request returns the page with no markers.

## Axis order: read the attributes, not the geometry

The point layers return **`geometry.x`/`geometry.y` in swapped order** relative to the
attributes: for every feature checked, `geometry.x` equals `Latitude` and `geometry.y` equals
`Longitude`. The `Latitude`/`Longitude` attribute fields are the correct pair (Alexandria
returns `Latitude 31.19`, `Longitude 29.92`). Nine points were first written from the geometry
and came out transposed; they were corrected on 22 Dec 2026 from the attribute fields and each
one now falls inside its own governorate.
