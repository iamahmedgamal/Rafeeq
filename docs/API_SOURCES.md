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
