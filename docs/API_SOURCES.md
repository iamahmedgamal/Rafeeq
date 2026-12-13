# Rafeeq V1.8.0 — API & Data Sources Registry

1. **AlQuran Cloud API** (`https://api.alquran.cloud/v1`) — Uthmani page text, Al-Tafsir Al-Muyassar (`ar.muyassar`), Al-Jalalayn (`ar.jalalayn`).
2. **EveryAyah & QuranicAudio** (`https://everyayah.com/`, `https://mirrors.quranicaudio.com/everyayah/`) — Verse-by-verse audio recitations (8 reciters).
3. **Islamic Network & MushafDatabase** (`https://cdn.islamic.network/`, `https://github.com/mushafdatabase/MushafDatabase-Ligature-Based-SVG`) — 604 Madinah Mushaf pages.
4. **AlAdhan API** (`https://api.aladhan.com/v1`) — 27 Egyptian governorates prayer timings.
5. **MP3Quran & RadioJar** (`https://www.mp3quran.net/api/v3/radios`) — Live Quran Radio streams.
6. **Open-Meteo** (`https://open-meteo.com/`) — Free weather forecast (CC BY 4.0).
7. **Open Exchange Rates** (`https://open.er-api.com/`) — Free currency rates.
8. **Google Gemini (`gemini-2.5-flash`)** — Server-side only (`api/ai.js`), quota-gated & cached.
9. **OpenStreetMap / Nominatim / Overpass / OSRM** — Abstracted via `src/utils/locationProviders.js` with `© OpenStreetMap contributors (ODbL)` attribution, 1.1s throttling, no Nominatim autocomplete, and no bulk OSM tile prefetching.
10. **Egyptian Official Portals** — `digital.gov.eg`, `moi.gov.eg`, `nat.gov.eg`, `cairometro.gov.eg`, `obs.enr.gov.eg`, `emis.gov.eg`, `mohp.gov.eg`.

## Rail — what the official channel publishes (verified 13 Dec 2026)

**Egyptian National Railways booking engine** (`https://obs.enr.gov.eg`). Public, no key, no cookie, no account; answers `Access-Control-Allow-Origin: *`, so the app calls it directly. Read in `src/utils/enrDay.js` and `src/utils/enrSeats.js`.

- `GET /api/v1/tickets/search?from=<id>&to=<id>&departureDate=YYYY-MM-DD&project=enr` — every train the railway sells between those two stations on that day, each with a step carrying `fromDate`/`finishDate`, `duration`, per-coach `seatCount` per class and `classesCostMap` (piastres). One request answers a whole day; no train number is sent. 8–20 s and 0.3–1.6 MB per route-day.
- Seat counts are per segment, not per train: CAIRO→ASWAN and EL-GIZA→ASWAN on 2026-12-16 return different counts for the same train (1010: 230 vs 16). Station-level availability is therefore available, one request per station pair. There is no per-stop breakdown inside one answer.
- Ordinary unreserved trains are in the same answer (class `GA 2`, e.g. Cairo→Alexandria 65 EGP). Sending `without_reservations=true` on its own returns nothing, so the default request is the complete one.
- A route-day where every train answers zero in every class (GIZA→CAIRO 2026-12-16: 45 of 45; صعيد مصر→القاهرة: 45 of 45) is not evidence that the trains are full. It is what a segment the railway is not selling online looks like, and the board says so instead of printing «نفدت» on every row.
- `GET /api/v1/trainWorkOrders/timeTable?from=YYYY-MM-DD&to=YYYY-MM-DD` — every trip the railway runs in the window with its ordered points (`t` minutes run, `st` minutes standing). 1,594 trips for one day, ~3.8 MB raw. This is the day's timetable; the booking answer only lists what is still on sale.
- `GET /api/v1/serviceTripPoints/stations?type=0&usedInTrips=true` — 667 stations with `params.station_code` and `used_in_obs` (1 = sold online). `GET /api/v1/serviceTripPoints/obsStations` — 4,052 rows including platforms and ticket offices.

**«صعيد مصر» is a station, not a fare zone.** It is the Upper Egypt station at Bashteel, opened October 2024 (Egyptian State Information Service, 12 Oct 2024, `https://sis.gov.eg/Story/281388`: «محطة قطارات صعيد مصر الجديدة، التي تُعرف باسم محطة بشتيل الجديدة»). ENR's booking engine sells it: 45 trips صعيد مصر→القاهرة and 42 القاهرة→صعيد مصر on 2026-12-16, and its record carries `used_in_obs=1`. Its station code is 40020, held in the record's `description` because ENR leaves `params.station_code` empty for this one entry. The separate «بشتيل» record (code 31825) is a different stop with `used_in_obs=0` — not sold online.

**Sleeping trains are a different operator.** Abela Trains Services Egypt (formerly Watania; `wataniasleepingtrains.com` redirects to `https://sleep.abelatrains.com/`) publishes a 2026 price list and timetable as a public PDF (`https://sleep.abelatrains.com/files/train_price_list_and_statins_new2.pdf`, dated 12 Oct 2026): trains 82/83, 86/87, 1086–1089, seasonal 1084/1085/1091/1092; Cairo/Alexandria–Aswan, with fares per single/double/child. Its stations are listed as «صعيد مصر (بشتيل)» there too. Their trains do not appear in ENR's timetable or booking answers, and no public availability feed is published — booking goes through Abela's own site and hotline 16086. Rafeeq therefore has no live sleeper availability to read, and none is inferred.
