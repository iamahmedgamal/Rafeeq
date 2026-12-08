# Rafeeq V1.8.0 — API, Data Sources & License Audit (Phase 0)

**Cost Policy:** Zero paid APIs or paid infrastructure activated without explicit owner approval.

| Provider / Source | Endpoint / Usage in Rafeeq | License & Attribution | Rate Limits & Usage Guardrails | Production Status |
| :--- | :--- | :--- | :--- | :--- |
| **AlQuran Cloud API** | `api.alquran.cloud/v1/page/{p}/quran-uthmani`, `ar.muyassar`, `ar.jalalayn` | Open Islamic API (attribution to AlQuran Cloud & King Fahd Complex) | Cached locally in `localStorage` & SW (`rafeeq-mushaf-v170`) | Active (Free) |
| **EveryAyah & QuranicAudio** | `everyayah.com/data/{Folder}/{SSSAAA}.mp3` & mirror | Free public Quran recitation CDN | Streamed on-demand per ayah; never bulk-downloaded | Active (Free) |
| **Islamic Network / MushafDatabase** | `cdn.islamic.network/quran/images/high-resolution/page{001..604}.png` & GitHub SVG V1.01 | Open-source Mushaf assets | Cached per-page on user view only | Active (Free) |
| **AlAdhan Prayer API** | `api.aladhan.com/v1/timingsByCity` | Free public API with attribution | Cached per governorate/month locally | Active (Free) |
| **MP3Quran & RadioJar** | `mp3quran.net/api/v3/radios`, `stream.radiojar.com/8s5u5tpdtwzuv` | Public Quran radio streams | Fallback rotation across 4 HTTPS streams | Active (Free) |
| **Open-Meteo** | `api.open-meteo.com/v1/forecast` | CC BY 4.0 (Non-commercial / attribution required) | Cached 30+ mins; used for Cairo/local weather | Active (Free) |
| **Open Exchange Rates** | `open.er-api.com/v6/latest/USD` | Free tier with attribution | Cached locally; daily refresh | Active (Free) |
| **Google Gemini (`gemini-2.5-flash`)** | `api/ai.js` (server-side only via `GEMINI_API_KEY`) | Google AI Terms | Enforced per-user (5 Free / 25 Pro) & global (800/day) caps + Phase 1 response cache | Active (Free Tier / Quota-Gapped) |
| **OpenStreetMap (OSM) / Overpass** | *Planned V1.8.0 Location Intelligence* | **ODbL** (Mandatory `© OpenStreetMap contributors` attribution) | **Strict Rule:** No bulk tile prefetching or offline tile scraping from public `tile.openstreetmap.org` | Planned (Provider Abstraction in Phase 1) |
| **Nominatim** | *Planned V1.8.0 Geocoding* | ODbL / OSMF Usage Policy | **Strict Rule:** Max 1 req/sec, custom User-Agent, **NEVER** use public Nominatim for search-as-you-type autocomplete | Planned (Guarded in Phase 1) |
| **OSRM / Valhalla** | *Planned V1.8.0 Routing* | BSD-2 / MIT (Public demo servers have no SLA) | Never treat public demo servers (`router.project-osrm.org`) as guaranteed production; always fall back to local Haversine/Transit graph | Planned (Guarded in Phase 1) |
| **Transport for Cairo GTFS** | *Planned V1.8.0 Transit Enrichment* | Open Transit Data (with attribution) | Import statically / via Admin review queue; never auto-publish unverified schedules | Planned |
| **Egyptian Gov & Transit Portals** | `digital.gov.eg`, `moi.gov.eg`, `nat.gov.eg`, `cairometro.gov.eg`, `obs.enr.gov.eg`, `emis.gov.eg` | Public official sources (links + disclaimers) | Inspected via Admin Radar (`api/radar.js`) with mandatory human verification | Active (Free) |
