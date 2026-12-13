# رفيق حي: سطر المناسبات التلقائي

Ahmed, 13 Dec 2026 (voice): the app should feel alive and react on occasions, holidays and vacations, and all of
it must be automatic rather than entered by hand — including the Hijri day rollover and deciding Eid from
Ramadan. One live line on the prayer card that changes by itself.

## What existed before this work

The Hijri pipeline was already built (Dec 9–10) and is what everything here reads:

| Piece | File | What it does |
| --- | --- | --- |
| Announced month starts | `src/data/hijriEgyptStarts.js` | Dar al-Ifta's month starts as data, each row with the statement URL |
| Egypt's Hijri day | `src/utils/hijriEgypt.js` | Answers "which Hijri day did Egypt announce" for a Gregorian day; `resolved:false` when no row settles it, and never invents one |
| Month file (no release needed) | `server/_hijriMonthsApi.js`, `server/_hijriMonthsStore.js`, `src/utils/hijriMonths.js`, `src/utils/hijriMonthsSync.js` | One published JSON the phones read (`GET /api/account?action=hijri_months`), a hand-set row from the dashboard, and a revert |
| Sighting-night watcher | `workers/hijri-watch/`, `server/_hijriStatementWatch.js`, `src/utils/darAlIftaStatement.js` | Cloudflare cron every 20 min through the Cairo night on the two candidate nights, reads the listing and the new article, writes a row only when the statement parses to the expected month and a plausible day; reports a missed night |
| Fasting rules | `src/utils/worshipHelpers.js` | Monday/Thursday, white days, Ashura, Arafah, Ramadan, and the hedge on an unsettled month edge |
| Notifications | `src/utils/dailyEvents.js`, `src/utils/notificationPrefs.js` | The evening-before fast notice, adhkar anchored to the prayer |
| Holidays table | `src/data/egyptHolidays.js` | The Labour Ministry's 2027 list with sources, and the occasions left out because their month was not announced |

What was missing: one line that picks between all of it, the Friday Kahf, the occasion of the day, and the days
off that depend on a month being announced (they were left out as "not announced yet" with nothing to fill them).

## What this adds

- `src/utils/occasions.js` — the Islamic occasions a day can carry (fixed Hijri day + month), the national
  occasion on a Gregorian day, and `holidaysFromHijriRows()`, which turns an announced month into its days off.
- `src/utils/liveLine.js` — the one line, chosen in one order: the occasion of the day, a national occasion, the
  fasting rule the app already had, tomorrow's occasion, then Friday's Kahf. Null on an ordinary day.
  It answers in the two lengths the app needs: `title`/`detail` are the card's pair for home v5's fixed 326x20dp
  box (the card draws the occasion in gold and adds the clause only when «occasion · clause» is 32 characters or
  fewer), and `full`/`fullDetail` are the sentence the prayer screen prints. One resolver, so the two screens cannot
  say two different things about one day.
  The card's budget also caught an older line: «غداً بداية الأيام البيض (13 هجرياً)» is 35 characters and would have
  clipped on the 12th of every month. The card now takes the words before its bracket as the occasion and the
  bracket as the clause («بداية الأيام البيض»), and the prayer screen keeps the sentence.
- `HolidaysCard` now lists Eid, Arafah and the Hijri new year as soon as their month is announced, with the
  statement linked, and stops saying «لسه ما اتعلنش» about them.
- The line is rendered in home v5's fixed live line (`data-testid="home-live-line"`, gold occasion + white clause,
  geometry untouched) and on the prayer tab (`data-testid="prayer-live-line"`, the full sentence). No source link
  sits beside it: the announced months and the holidays list are listed on the sources page.

## Where every date comes from

| Date | Source | Automatic? |
| --- | --- | --- |
| The Hijri day | Dar al-Ifta's announced month row, published at `GET /api/account?action=hijri_months` | Yes — the watcher writes the row the night of the sighting; a person can also set it from the dashboard, and the row records who and when |
| Eid al-Fitr, Arafah, Eid al-Adha, Hijri new year, Mawlid | The same announced rows: 1 Shawwal, 9–13 Dhul-Hijjah, 1 Muharram, 12 Rabi' al-Awwal | Yes — `holidaysFromHijriRows()`; a month that is not announced produces no row at all |
| Ramadan's first day | The announced 1 Ramadan row | Yes |
| National holidays and occasions | Labour Ministry decree 294/2025 and the outlets that dated it (`HOLIDAYS_SOURCES`) | No — the list is data in the repo, and the day off itself is a cabinet decree |
| The day off for any occasion | Cabinet decree, read by a person shortly before | No — the card and the line say «الإجازة بتتأكد بقرار مجلس الوزراء» |
| Friday Kahf | Weekday | Yes |
| Monday/Thursday, white days, Ashura, Arafah fasts | The resolved Hijri day + weekday | Yes |

## What is still not automatic

1. **The announcement itself.** The watcher can only read what Dar al-Ifta publishes, and it is built to write
   nothing when the page does not parse. If the page changes shape, the night is reported as missed in the
   dashboard (`watch.missed`) instead of guessing. Until the row lands, the app dates the day from the calculated
   calendar and marks it «(تقدير)», and no occasion is named on it.
2. **Whether the watcher is running.** It is a separate Cloudflare Worker (`rafeeq-hijri-watch`) with a cron and a
   `CRON_SECRET`. Its last run, the reason, and any missed night show on the dashboard's Hijri screen. That is a
   Cloudflare setting, not something the app can check.
3. **The day off.** A decree can move a midweek holiday to Thursday; nothing publishes that as data the app can
   read, so it stays a dashboard edit (`mergeHolidayOverrides`).
4. **School vacations and mid-year breaks.** No official machine-readable source was found; nothing is in the app,
   and nothing is invented here.
5. **National rows carry one shared source list, not a URL per row.** The Islamic rows carry the statement URL
   themselves.

## Verified against the authority

Read on 13 December 2026: Dar al-Ifta's statement for Rajab 1448 (`.../articles/details/12627`) announces Thursday
10 December 2026 as 1 Rajab 1448, which is the row the app dates today (Sunday 13 December = 4 Rajab) from. The
published month file (`GET /api/account?action=hijri_months`) answered 200 with 11 announced months, every row
carrying its statement URL and the person who confirmed it.

## Tests

`tests/liveLine.test.mjs` holds the line's order, the Friday line, the Eid that exists only because a month was
announced, the hedge on an unsettled day, the tomorrow line, the decree caveat, and the no-Arabic-Indic-digit rule.
