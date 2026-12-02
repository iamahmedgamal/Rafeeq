# Next batch plan (after 2.10.51)

## Prayer times and azkar by GPS, anywhere in the world
Source: Ahmed, from a real test (a friend in Saudi Arabia opened the app and got Egyptian governorates). Logged 02/12/2026. Plan only, nothing built.

What exists now (read from the code, 02/12/2026):
- Times come from the AlAdhan API (src/utils/prayerCalendar.js, src/data/worship.js), with a fixed list of Egyptian governorates (src/utils/prayerCities.js). Egyptian cities are queried by coordinates and rejected unless the answer is in Cairo time.
- GPS permission code already exists (src/utils/location.js, Capacitor Geolocation).

Proposal:
1. Auto mode (default): on first run ask for location permission, use coarse location, query AlAdhan by coordinates, take the timezone from the response (and check it against the device timezone). Show the city name from a reverse lookup, or a plain "your location" label if none.
2. Manual mode: keep the governorate list and add a free-text city search for anywhere else. Needs a free geocoder (candidates to verify before use: the AlAdhan city lookup, Open-Meteo geocoding; check each one's free-use terms and rate limits first). No paid services.
3. Calculation method by region, not one fixed method: Egyptian General Authority of Survey in Egypt, Umm al-Qura in Saudi Arabia and the Gulf where applicable, a sensible default elsewhere, plus a method picker in settings. Verify the exact method list and region mapping against AlAdhan's documentation before building.
4. Offline: cache the last month of times for the last known location (prayerCalendar already fetches a calendar). If the API is down and there is a cache, use it. If there is no cache, say so. Do not invent times.
5. Notifications and widget: re-schedule the adhan notifications and the widget countdown when the location changes by a set distance or the timezone changes. Keep the battery saver rules: no continuous GPS, check on app open and on a slow background interval.
6. Edge cases to test: high latitudes (Fajr/Isha rules), travelling across timezones, DST countries, permission denied (fall back to manual), the Hijri date near the date line, Qibla direction from the actual coordinates.
7. Azkar: the day/night azkar timing follows the same prayer times, so they follow the location automatically. Dates stay dd/mm/yyyy, Latin digits.
8. Free-only check: AlAdhan is free and keyless today; confirm its current terms and rate limits before relying on it. An offline calculation library is an option that removes the network dependency; its licence needs checking before use.
9. Play build: location permission rationale text must match the Data Safety form. Review before shipping.

Open question for Ahmed: auto location on by default, or ask once on first run and remember the choice? (Proposed: ask once.)
