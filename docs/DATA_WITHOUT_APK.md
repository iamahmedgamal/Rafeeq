# Shipping data without a new APK (2.10.51 design)

Status: design plus what is built on release/2.10.51. Nothing here is shipped. Rules are not deployed.

## How each data type reaches the app today
| Data | Source | Offline behaviour |
|---|---|---|
| Services, transit, intercity, guides | Firestore, read through `src/utils/refCache.js` | localStorage cache, fresh 24 h (guides 48 h), stale copy is used when offline, bundled copy when no cache. Cap 600 docs / 900 KB |
| Products and alternatives | `products_public` API plus bundled seed | search results are not cached beyond the session. Bundled seed is the offline floor |
| appContent / siteContent / productCriteria / brandReference | `settings/<kind>` via `publishedConfig.js` | one read per 6 h, last copy kept in localStorage, bundled data when none |
| Boycott brand reference | bundled list, merged with `settings/brandReference` rows (built) | bundled list is always the floor; overlay never deletes bundled rows |
| Places and offices directory | bundled | needs a new APK today |

## Built on this branch
- Brand reference overlay: validator, merge, dashboard tab with preview, diff and review dialog, `brandReference` published-config kind, rules edited in the file only.
- Curated barcode prefixes on brand rows and the unknown-barcode brand fallback, with conflict checks.
- Catalog Import for products (existing) is used for the Fine rows. Files are staged in `data-queue/2.10.51/`.

## Offline caching of server-driven data, with logos
- Data: the existing pattern holds. Last good copy in localStorage, bundled floor, never block on the network. The overlay document is small (400 rows max), so it fits the quota.
- Logos: a brand row has no logo field today (patch files carry an empty `logo`). Proposed: store a logo as a small https URL on the row, show it with `loading=lazy`, and let the service worker or WebView HTTP cache keep the image. Logos are not stored in localStorage (quota) and a missing logo shows the text initials. Needs a decision on hosting (our own site's `/brand-logos/` path, so no third-party image hosts) before building. Not built.
- A published overlay is applied only after it passes the same validator the dashboard uses. A damaged document means "no overlay".

## Step two: bulk places and offices
- Places batches 34 and 37 are about 218 rows. They have no bulk import type. Single appContent overlay entries would work, but one document per place does not scale.
- Proposal: a `places` Catalog Import type (collection `placesCatalog`) with the same preview, review and rollback flow as schools, a refCache entry with a 600-doc cap check (otherwise split by governorate), and the bundled directory as the floor. Duplicates against bundled places are matched by name and governorate and shown in the diff, never auto-merged.
- Not built. The documented prerequisite is the owner's go-ahead and a rules/index review.

## Gates before anything reaches users
1. Owner approves the rules deploy for `brandReference`.
2. Owner approves the wording lines (listed in the review package).
3. A CI build and a device test of the changed screens. Emulator CI is not a device test.
