# API_SOURCES.md — External APIs & Open Data Provenance

| Service | Endpoint / Provider | Auth / Cost | Caching & Limits | License / Notes |
| :--- | :--- | :--- | :--- | :--- |
| **AlQuran Cloud** | `https://api.alquran.cloud/v1` & `https://cdn.islamic.network/quran/audio-surah/128` | Free, No Key | `localStorage` per page (`rafeeq_mushaf_p_N`) | Open public Quran text & audio CDN |
| **Madinah Mushaf SVGs** | `https://cdn.jsdelivr.net/gh/mushafdatabase/MushafDatabase-Ligature-Based-SVG@main/svg/` | Free, No Key | Cache Storage (`rafeeq-mushaf-v10`) + `sw.js` | Open-source SVG Mushaf assets |
| **AlAdhan Prayer Times** | `https://api.aladhan.com/v1/timingsByCity` (`method=5` Egypt) | Free, No Key | `localStorage` (`rafeeq_prayer_times`) | Free public API |
| **Open-Meteo Weather** | `https://api.open-meteo.com/v1/forecast` | Free (Non-commercial), No Key | 3h `localStorage` cache, 4.5s timeout | CC-BY 4.0 |
| **ExchangeRate-API Open** | `https://open.er-api.com/v6/latest/USD` | Free Open Access, No Key | 6h `localStorage` cache, 5s timeout | Attribution shown in `Abroad.jsx` |
| **Google News RSS** | `https://news.google.com/rss/search` (via `/api/radar`) | Free, Staff-only backend | 4.5s timeout per feed, deduplicated | Staged for Admin review only; never auto-published |
