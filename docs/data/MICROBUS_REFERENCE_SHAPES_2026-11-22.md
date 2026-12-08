# Embedded microbus reference inventory

Computed locally from `src/data/transit.js`, not an external service check.

-57 array records total.
-47 records use id/city/routes.
-10 appended legacy records use area/lines, without id.
-Three exact names occur twice. Other similar names may overlap; the array is not proof of57 distinct physical stops.

The read-only UI adapter now preserves the existing route and location text from either shape, creates unique UI keys, and includes legacy route text in destination search. The city filter matches legacy area text only when no city is present. No new city assignment or geographic verification is made. No records were merged or removed. No route service or fare is newly verified.

Actual app UI with external HTTPS blocked showed a legacy record in name search with its four stored routes, retained after Giza filtering. Mobile screenshots were inspected. No production access or publication.
