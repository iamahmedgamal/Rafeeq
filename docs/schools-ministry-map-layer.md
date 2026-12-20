# Schools: the ministry's map layer (20 Dec 2026)

`https://geoportal.emis.gov.eg` (مركز معلومات وزارة التربية والتعليم) hosts an ArcGIS
portal. One hosted feature service carries school points:

- layer: `Hosted/service_3c6da6e69f8746b190aaff3d9371a4b1/FeatureServer/0` (point, wkid 4326)
- fields: `school_name`, `school_address`, `mud_name` (governorate), `ea_code` (administration)
- **count on 20 Dec 2026: 7,075**; 6,925 collected in this pass (150-row pages, one page short).

**It is not a registry of every school in Egypt.** The service's owner is `esri.dev`,
the count is far below the country's school count, and names are the government schools'
naming. It is the ministry's map layer, and that is how it is described in the app.

## What it matched

Strict rule: the school name must equal the layer's `school_name` after normalisation
**and** the row's governorate must equal `mud_name`. No name-only matches.

**14 rows** matched: 13 South Sinai schools from the directory and one Giza academy.
They carry `q:'exact'`, `c:'official'`, the layer URL as `src`, and the ministry's own
`school_name` as `nid`.

The app's other school rows are private, international, Nile, STEM and Japanese schools;
the layer carries government schools under different names, so they do not match and
stay as they are.

## Reaching it

Only the agent's fetch tool reaches the host; plain HTTP from the sandbox times out
(`000`). Pages are fetched with
`query?where=1=1&outFields=school_name,school_address,mud_name,ea_code&returnGeometry=true&outSR=4326&resultOffset=N&resultRecordCount=150&f=json`
(150 rows ≈ 33 KB, under the fetch tool's 50 KB cap).
