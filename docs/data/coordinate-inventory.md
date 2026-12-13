# Coordinate inventory (13 December 2026)

The bundled inventory has all 6,709 supplied records. The JSON columns, in order, are name, kind, area, precision, latitude, longitude, source kind, source URL, source note, and optional previous claim. A previous claim keeps the supplied precision, coordinates, source kind, URL and note for audit. It is never passed to the navigation UI.

| Usable precision | Offices | Schools | Nurseries | Total |
| --- | ---: | ---: | ---: | ---: |
| Building point with an official source recorded | 1,028 | 3 | 0 | 1,031 |
| Named map or directory pin, not official | 11 | 807 | 76 | 894 |
| Area only | 3,874 | 99 | 236 | 4,209 |
| Governorate only | 247 | 26 | 1 | 274 |
| No usable point | 262 | 19 | 20 | 301 |

The 301 without a usable point include 190 originally blank, 105 held address-geocoder claims, and 6 map pins shared across conflicting districts. None of those rows gets directions. Named map and directory pins are labelled separately from official pins. Area and governorate points never supply directions or building distances. Source notes preserve the recorded method; inherited claims are not a new row-by-row re-verification. The two new school points were read from the [SABIS Cairo official contact page](https://isccairo.sabis.net/contact-us) (named branch directions link) and [Cairo American College official contact page](https://www.cacegypt.org/index.php/contact-us) (named campus marker in the embedded Leaflet map).

The location directories can find any row offline. Existing school and office cards join only on a unique name and location match, with location changes and ambiguous identities held back. The source export has no app IDs and includes names that are shared by distinct offices, so it must not override cards by name alone.
