# The national GIS (EGIS/IDSC): what it has, and what it does not settle (20 Dec 2026)

`https://www.egis.idsc.gov.eg/server/rest/services` publishes one point layer per kind of
government facility. Counts read on 20 Dec 2026:

| layer (id) | count | layer (id) | count |
|---|---:|---|---:|
| مدارس (6) | 4,417 | مستشفيات (25) | 374 |
| مراكز إسعاف (31) | 466 | مياه الشرب والصرف (12) | 512 |
| محاكم (15) | 8 | منشآت شرطية (19) | 8 |
| دواوين حكومية (24) | 3 | مخابز (2) · مساجد (3) · كنائس (4) … | — |

Each point carries `Name`, `Address` and a coordinate (wkid 4326).

## Governorate by measurement, not by guess

The layers have **no governorate field**, and a name-only match produced false pairs
(`النهضة` landed on a school in Aswan). So the governorate is computed geometrically from
the portal's own boundary layer:

`GovServicesEgyBorders/MapServer/2` (`State`, 27 polygons) → point-in-polygon, ray
casting, holes honoured. A point that falls **outside every polygon is dropped**, never
assigned to the nearest one.

Of the 4,417 school points, **4,390 fall inside a governorate and 27 fall outside**.

## What it settles for this app: nothing yet

With the governorate known, name + governorate matching against the app's rows gives
**0 matches** — for schools, ambulance, police, courts and government rows alike.

The reason is coverage, not method: the layer holds 2,197 Alexandria, 1,295 Kafr El-Sheikh,
418 Aswan, 234 Suez, 204 Port Said points and almost nothing elsewhere, while the app's
rows in those governorates are private, international and specialised facilities the layer
does not carry under those names. The water layer is wastewater plants, not the customer
service centres the app lists.

## What it is good for

A **"nearest school"** answer: 4,390 named school points with a measured governorate. The
file is handed over as data; nothing is wired into a screen by this commit.

## Reaching it

Only the agent's fetch tool reaches the host. Pages are read with
`.../MapServer/<id>/query?where=1=1&outFields=Name,Address&returnGeometry=true&outSR=4326&resultOffset=N&resultRecordCount=150&f=json`
(150 rows stays under the 50 KB fetch cap).
