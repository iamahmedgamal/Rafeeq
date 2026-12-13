# Prayer times on the device

The prayer screen used to have one source for its times: AlAdhan. A phone with no network and no day
saved from an earlier answer had nothing to show, so a cold start read «مفيش مواقيت محفوظة» over a
prayer time that is a solar fact about the phone's own coordinates.

Today's times are now computed on the phone, and the provider corrects them when it answers. This file
is the measurement behind that: what was compared, with what, and what the gap is.

Read 13 December 2026.

## What is computed, and with whose numbers

`src/utils/prayerLocal.js` computes Fajr, sunrise, Dhuhr, Asr, Maghrib and Isha from the sun for the
place and the day, using the arithmetic this repo already had (`src/utils/prayerSolar.js`, until now
used only by the country tables).

Nothing in it is invented. `src/data/prayerMethodParams.js` carries, for each method the provider
publishes, the Fajr angle, the Isha angle or interval, the Maghrib angle or minutes, and the
per-prayer offsets, all read from:

- `https://api.aladhan.com/v1/methods` — the angles and intervals;
- `https://api.aladhan.com/v1/calendar/{year}/{month}?method={id}` — the `meta.offset` block, which is
  where the provider publishes the minutes it adds or removes per prayer (Diyanet: Sunrise -7, Dhuhr
  +5, Asr +4, Maghrib +7; Dubai: Dhuhr and Maghrib +3; Morocco: +5; Portugal: Dhuhr +5).

Asr is the Shafi'i shadow (an object's shadow equals its height) for every method, which is what this
app already promised: one method for all five prayers, no separate school setting.

## Egypt, against the table the mosques follow

Reference: Dar al-Ifta's own daily table, `https://www.dar-alifta.org/ar/Prayer/GetPrayer?town=<town>`,
read 13 December 2026. Ten towns, every day of December 2026 (31 days, 320 rows per prayer), method 5
(Egyptian General Authority of Survey: Fajr 19.5°, Isha 17.5°, no offsets), printed to the nearest
minute.

Each cell is `max gap in minutes / mean absolute gap in minutes`:

| Town | Fajr | Sunrise | Dhuhr | Asr | Maghrib | Isha |
| --- | --- | --- | --- | --- | --- | --- |
| Cairo | 1 / 0.38 | 1 / 0.31 | 1 / 0.31 | 1 / 0.28 | 1 / 0.06 | 1 / 0.22 |
| Alexandria | 1 / 0.38 | 1 / 0.31 | 1 / 0.19 | 1 / 0.31 | 1 / 0.19 | 1 / 0.22 |
| Asyut | 1 / 0.16 | 1 / 0.28 | 1 / 0.03 | 1 / 0.03 | 1 / 0.06 | 1 / 0.25 |
| Aswan | 1 / 0.47 | 1 / 0.66 | 1 / 0.16 | 1 / 0.13 | 1 / 0.38 | 1 / 0.16 |
| Luxor | 1 / 0.16 | 1 / 0.31 | 1 / 0.19 | 1 / 0.03 | 1 / 0.03 | 0 / 0.00 |
| Matrouh | 1 / 0.09 | 1 / 0.19 | 1 / 0.09 | 1 / 0.22 | 1 / 0.03 | 0 / 0.00 |
| Sharm El Sheikh | 1 / 0.16 | 1 / 0.28 | 1 / 0.03 | 0 / 0.00 | 1 / 0.03 | 1 / 0.13 |
| Sallum | 1 / 0.25 | 1 / 0.38 | 1 / 0.13 | 1 / 0.06 | 1 / 0.06 | 1 / 0.03 |
| Port Said | 1 / 0.19 | 1 / 0.19 | 1 / 0.03 | 1 / 0.03 | 1 / 0.09 | 1 / 0.03 |
| Sohag | 1 / 0.19 | 1 / 0.31 | 0 / 0.00 | 1 / 0.03 | 1 / 0.16 | 1 / 0.09 |

Totals over the 320 rows of each prayer: Fajr max 1, mean 0.24, exact 243; sunrise max 1, mean 0.32,
exact 217; Dhuhr max 1, mean 0.12, exact 283; Asr max 1, mean 0.11, exact 284; Maghrib max 1, mean
0.11, exact 285; Isha max 1, mean 0.11, exact 284.

**No prayer in any town is more than one minute from the published table**, and most are exact. The
remaining minute is not a parameter that can be tuned: our solar arithmetic puts the event a fraction
of a minute from where the authority's does, and the difference flips the printed minute when the event
falls near the half minute. Refining the solar model at the event's own instant was measured too and
made the gap slightly worse against both references, so the arithmetic is unchanged.

Cairo on 6 December 2026 is exact on all six times (05:05, 06:37, 11:46, 14:36, 16:55, 18:17); the test
file holds that day as a regression.

## Egypt, against the provider, over a full year

Reference: `https://api.aladhan.com/v1/calendar/2026/{month}?latitude=…&longitude=…&method=5` for six
cities, 365 days each (2,190 rows per prayer), printed to the nearest minute. `max / mean`:

| City | Fajr | Sunrise | Dhuhr | Asr | Maghrib | Isha |
| --- | --- | --- | --- | --- | --- | --- |
| Cairo | 1 / 0.31 | 1 / 0.23 | 1 / 0.01 | 1 / 0.59 | 1 / 0.12 | 1 / 0.12 |
| Alexandria | 1 / 0.28 | 1 / 0.24 | 1 / 0.03 | 1 / 0.57 | 1 / 0.12 | 1 / 0.13 |
| Asyut | 1 / 0.22 | 1 / 0.22 | 1 / 0.01 | 1 / 0.57 | 1 / 0.08 | 1 / 0.11 |
| Aswan | 1 / 0.27 | 1 / 0.21 | 1 / 0.03 | 1 / 0.58 | 1 / 0.10 | 1 / 0.07 |
| Marsa Matruh | 1 / 0.30 | 1 / 0.25 | 1 / 0.01 | 1 / 0.63 | 1 / 0.11 | 1 / 0.12 |
| Sharm El Sheikh | 1 / 0.26 | 1 / 0.19 | 1 / 0.02 | 1 / 0.56 | 1 / 0.10 | 1 / 0.12 |

The Asr mean of about 0.6 is the one place where the provider and Egypt's own table disagree with each
other: AlAdhan's Asr is up to a minute later than Dar al-Ifta's (Cairo, 13 December 2026: provider
14:38, Dar al-Ifta 14:37, device 14:38). Where the two references disagree, the app follows the
provider's arithmetic, which is what it showed before this change.

## The rounding rule

Both references print the nearest minute, so a device day prints the nearest minute
(`clockMinutes(minutes, suffix, 'nearest')`). Rounding a window open instead (`'up'`, the rule the
country tables use) would put the app a minute *after* the mosque on most days; rounding down would put
it a minute before, which for Maghrib means breaking the fast before the table says. Nearest is the
smallest gap to the table in both directions: 76-89% of the measured rows are exact.

## Every other method

Each computable method was checked against the provider's own calendar for one month (June 2026) in a
city of its own country, with the parameters and offsets above. Max gap per prayer, in minutes:

| Method | City | Fajr | Sunrise | Dhuhr | Asr | Maghrib | Isha |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0 Shia Ithna-Ashari | Tehran | 1 | 1 | 0 | 1 | 0 | 0 |
| 1 Karachi | Karachi | 1 | 1 | 1 | 1 | 0 | 1 |
| 2 ISNA | Chicago | 0 | 0 | 1 | 1 | 1 | 1 |
| 3 Muslim World League | Jakarta | 1 | 1 | 1 | 1 | 1 | 0 |
| 4 Umm al-Qura | Riyadh | 1 | 1 | 0 | 1 | 0 | 0 |
| 5 Egyptian Survey | Cairo | 1 | 0 | 0 | 1 | 0 | 1 |
| 7 Tehran | Tehran | 1 | 1 | 0 | 1 | 0 | 0 |
| 8 Gulf Region | Riyadh | 1 | 1 | 0 | 1 | 0 | 0 |
| 9 Kuwait | Kuwait City | 1 | 1 | 0 | 1 | 1 | 0 |
| 10 Qatar | Doha | 1 | 1 | 0 | 1 | 1 | 1 |
| 11 Singapore | Singapore | 1 | 1 | 1 | 1 | 1 | 0 |
| 13 Diyanet | Istanbul | 1 | 1 | 0 | 1 | 1 | 0 |
| 14 Russia | Makhachkala | 1 | 1 | 1 | 1 | 0 | 1 |
| 16 Dubai | Dubai | 1 | 1 | 1 | 1 | 1 | 0 |
| 17 JAKIM | Kuala Lumpur | 1 | 1 | 1 | 1 | 1 | 1 |
| 18 Tunisia | Tunis | 1 | 1 | 0 | 1 | 1 | 1 |
| 19 Algeria | Algiers | 1 | 0 | 0 | 1 | 1 | 1 |
| 20 Kemenag | Jakarta | 1 | 1 | 1 | 1 | 1 | 0 |
| 21 Morocco | Casablanca | 1 | 1 | 0 | 1 | 1 | 1 |
| 22 Lisbon | Lisbon | 1 | 1 | 0 | 1 | 0 | 1 |
| 23 Jordan | Amman | 1 | 0 | 0 | 1 | 1 | 0 |

Three methods are **not** computed on the device, and `src/data/prayerMethodParams.js` says why for
each: 12 (France — the provider shortens a short summer night with its own rule, and this app fills a
short night with the rule the person chose instead, so the two answers are ten minutes apart in June);
15 (Moonsighting — a seasonal formula, not an angle); 99 (custom — numbers this app never sends). For
those the app asks the provider exactly as before, and with no network and nothing saved it shows the
honest empty state rather than a number it cannot stand behind.

## The clock, and the guard on it

A time can only be printed on a clock. The order is: the zone the provider answered for this same place
last time; a fix, in the phone's own zone; an Egyptian city, in Cairo's; a chosen country, in the
phone's zone only when that zone names the same country. Anything else asks the provider.

A fix is the one case where the phone's zone is a guess about where the coordinates are, and a wrong
guess moves every time by an hour. Solar noon is the check: no place has its transit before 10:00 or
after 15:00 on its own clock, so a zone that puts it outside that window is refused for that fix
instead of shown.

## Known limitation: a phone zone that is an hour stale

Accepted on purpose, 13 December 2026, after measuring the two candidate checks and rejecting both.

The case: a GPS fix, no provider zone saved for that place yet, and a phone whose own time zone is an
hour out (still on Cairo time in Riyadh). The clock guard above catches a gross mismatch — no place has
its transit outside 10:00-15:00 — but a one-hour error keeps noon inside that window, so it is accepted
and the times would be an hour off. That is the worst failure this app could print.

Two checks were measured over the 204 places the app ships (Egypt's governorates and towns, plus every
city in `data/prayerCountryCities.js`) against the 250 rows in `data/prayerCountries.js`. Neither
separates a legitimate user from the error:

- **Nearest country point.** "The fix's nearest country point must be its own country" misclassifies
  47 of the 204 places. Malmö is 28 km from Copenhagen's point and 513 km from Stockholm's; Los
  Angeles, Perth, Novosibirsk, Basrah, Tangier, Taba and Halayeb are all refused too. A rule that
  refuses Sweden to protect Riyadh is not a rule.
- **Zone offset against the fix's own sun.** Cairo's longitude gives a solar offset of 2.08 h, so
  Egypt's +2 in winter is 0.08 h away and its +3 in summer is 0.92 h away — while the Riyadh fix on a
  Cairo zone is 1.11 h away. A one-hour tolerance refuses Egypt every summer; a 1.5-hour tolerance
  lets the Riyadh case through. There is no threshold that separates them.

So the risk is carried, and it is narrow: it needs a first offline open in a place the app has never
been online in, with a phone zone an hour stale. The provider's zone for that place, once cached, wins
over the phone's zone for every later computation, so one connection closes it for good. A distance
threshold invented on top of data that does not carry country geometry would refuse more real users
than it protects, and every refusal is a card that says nothing.

The real fix is a zone-boundary table — which zone a coordinate falls in, not which zone a country is
filed under. That is data work and has not been done.

## What else a computed day carries, and what it does not

A computed day is the same shape the provider's calendar already had (`dateKey`, `timezone`, `timings`,
`method`), plus `computed: 'device'` and `source: 'device'` on the snapshot, so the screen can say where
the numbers came from (the «مصدر المواقيت» line says «محسوبة على جهازك بنفس طريقة AlAdhan»).

The country's published table (`src/data/prayerCountryOverrides.js`) and the high-latitude rule
(`src/utils/highLatitude.js`) apply to a computed day exactly as they apply to the provider's, so a
person in Yemen or above the polar circle gets the same answer whichever way the numbers arrived.

The Hijri date is left empty on a computed day on purpose. Egypt's day comes from Dar al-Ifta's
announcement (`src/utils/hijriEgypt.js`), and for anywhere else a calculated Hijri date would be this
app asserting a month start nobody announced. The screen already prints nothing rather than a guess.
