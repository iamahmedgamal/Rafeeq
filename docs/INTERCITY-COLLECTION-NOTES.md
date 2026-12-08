# Intercity collection: engine notes

Kept by the daily intercity sweep for Rafeeq (todo-01M815K5VRV2J3JMTCDTD0HS0S).
Read this before touching any operator engine. Read-only work only: no bookings, no logins, no publishing.

## Rules that govern every row
- Accuracy over coverage. A row that cannot be tied to the right route on the operator's own page does not get recorded.
- Every price is a dated sample, never a standing fare. Prices move by a pound or two between days; a new date is a new row, not a correction of the old one.
- Single-source numbers are flagged, not published. Go Bus prices are "starts from"; GoMini and Royal are ranges and stay ranges.
- Station names: Arabic city name primary, the site's own station label secondary. Blue Bus and Super Jet only show English station names, so those are marked not site-verified in Arabic.

## Go Bus (go-bus.com): the session trap
The search is held in the browser session, not in the URL. Opening a search URL that changes only the station slug leaves the previous search's trip cards on the page while the address bar shows the new route. On 5 Dec three pulls came back with the wrong city's cards for exactly this reason.

Defence, applied to every pull since:
1. Navigate to `/en` first, then to the search URL.
2. URL shape: `/en/search/<slug>?from=8&to=<id>&firstDate=<YYYY-MM-DDT00:00:00.000Z>&typeTrip=1&from_city=<city>+&to_city=<city>`. The `from_city` / `to_city` pair is what actually switches the search; without it the session wins.
3. After the read, check the trip cards' own arrival label against the route. If it does not match, re-navigate and re-read. Never record a card whose arrival label is a different city, however plausible the URL looks.
4. Wrong weekday: re-navigate with `T12:00:00.000Z`.
5. Click "Show more trips" until the button disappears, then read again.

Station ids seen: 8 Cairo Tahrir, 1 Hurghada, 18 Alexandria Moharam BK, 3 Sharm El Sheikh, 68 Marsa Matrouh, 57 Luxor, 378 Port Said Downtown, 36 Assiut.

Route codes: CAI-HRG, CAI-ALE, CAI-SHM, CAI-MTR, CAI-LXR, CAI-PSD, CAI-ASI. Assiut is CAI-ASI. Never label Assiut as ASW or Aswan: the 4 Dec expansion file did that by mistake for 8 rows (samples index 49-56), and the correction is in correction-cai-asi-2026-12-05.json.

## Blue Bus (booking.bluebus.com.eg)
`/result?departureCity=EGxxx&arrivalCity=EGxxx&departureDate=YYYY-MM-DD&pax=1&locale=ar&currency=EGP`. City codes: CAI, ALE, QEN, AMK (Qus), HRG, SPX (Giza). Read the page as text, not as the accessibility tree: the trip list lives in an iframe the tree reads as empty. The date strip on the results page also shows the neighbouring days' cheapest price, which is a useful cross-check but is not itself a sample.

CAI -> ALE has shown no trips while ALE -> CAI runs five, every day from 3 Dec. Watch it each cycle. Once seven consecutive daily checks come back empty (that would be the 9 Dec check), treat it as a route suspension rather than a page quirk and say so to main.

## Super Jet (superjet.transport-ticket.com)
Same engine family as Blue Bus, same URL shape plus `marketingCarrierCode=SUJT&retailerPartnerNumber=<the carrier's own partner number>`. That number belongs to the carrier, not to us, so it is not written down here and the app never sends it. Prices are fractional (322.89, 484.33) and differ by fare class; keep the decimals.

## White Bus (whitebusegypt.com)
`/ar?from=<id>&to=<id>&date=YYYY-MM-DD`. Station ids: 29 رمسيس, 30 نادي السكة, 31 السقالة, 32 الفيروز-الأحياء, 33 رأس غارب, 34 ش النصر, 35 الأقصر, 36 الاحوار المدنية, 37 قنا الجديدة, 39 مصنع الألومنيوم, 40 نجع حمادى, 41 6 أكتوبر-جامع الحصري, 42 ش مراد. No login needed to see trips and prices; login is only needed to book. The list shows seat counts and "مكتمل" for sold out, and no arrival time.

## West & Mid Delta (west-bus.com)
`/master/tripcity?from_city_id=&to_city_id=&trip_date=YYYY-MM-DD`. Needs the config that is not the default; the default one times out on this site. City ids: 1 القاهرة, 2 الاسكندرية (full 129-city map in the workspace copy of westdelta-city-ids.txt). Each departure is priced once per arrival stop, so one trip can appear twice (Cairo and Airport); the trip code is recorded so the two are not mistaken for duplicates.

## Golden Horse (goldenhorse-eg.com)
The domain has served another company's site (go-bus.com) in the browser on three configurations. No data is taken from a mismatched page. Retry occasionally; nothing else to try until it serves its own site.

## Checking what is live (intercityData)
The published intercity rows are a Firestore collection, `intercityData`, read by the app through `loadRefCollection` (`src/utils/refCache.js`); the editor is `src/admin/AdminTransitRecords.jsx`, which loads 100 records per batch.

**Never check it with the app's public client key.** That key lives in `google-services.json` and the quota behind it is the live app's, on the user's own account. On 5 Dec 2026 a single `runQuery` against `intercityData` spent it: the next call and every one after, including a control query on `transitData`, came back 429 RESOURCE_EXHAUSTED. One probe was enough to make the route useless for the night, and a check must not cost the app its reads.

Use the authenticated dashboard session in the cloud browser instead, once per check. If the dashboard cannot show the raw rows with their ids, then the check needs a server-side read with proper credentials and is left for the user to enable; say that rather than reaching for the public key again.

## Per-cycle checklist
1. Pull every pair in scope for the next day's travel.
2. Validate each page against the route before recording.
3. Build the queue file with `sampleDate`, `travelDate`, `sources`, `emptySearches`, `samples`.
4. Send main one report with the queue file attached, counts first.
5. Release every lease and record a site outcome for each site used.
