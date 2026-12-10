// Dar al-Ifta's announced month starts for Egypt, one row per month the authority has announced.
// Each row is the Gregorian date Egypt declared as the first day of that Hijri month, with the
// statement it came from, so a reader can check every number against the authority itself.
//
// The app otherwise follows AlAdhan's Umm al-Qura calendar, which agrees with Egypt in most months
// and not in others — 1 Ramadan 1447 was 19 Feb 2026 in Egypt and 18 Feb 2026 in Umm al-Qura, while
// 1 Shawwal and 1 Dhul-Hijjah of the same year agreed. A fixed offset would break the months that
// agree, so the announced dates live here as data.
//
// This list is the offline fallback: a phone that has never synced, or one whose sync failed, still dates the day
// from here. It is kept in step with the published month file (GET /api/account?action=hijri_months) so the two
// cannot answer differently. To update without a release: publish the row to the month file, which reaches an
// installed app through localStorage key 'rfq_hijri_egypt'; src/utils/hijriEgypt.js merges both, newest data winning.
export const HIJRI_EGYPT_STARTS = [
  { hy: 1447, hm: 9, start: '2026-02-19', source: 'https://www.dar-alifta.org/ar/articles/details/11039' },
  { hy: 1447, hm: 10, start: '2026-03-20', source: 'https://www.dar-alifta.org/ar/articles/details/11079' },
  { hy: 1447, hm: 11, start: '2026-04-19', source: 'https://www.dar-alifta.org/ar/articles/details/11112' },
  { hy: 1447, hm: 12, start: '2026-05-18', source: 'https://www.dar-alifta.org/ar/articles/details/11149' },
  { hy: 1448, hm: 1, start: '2026-06-16', source: 'https://www.dar-alifta.org/ar/articles/details/11188' },
  { hy: 1448, hm: 2, start: '2026-07-15', source: 'https://www.dar-alifta.org/ar/articles/details/12259' },
  { hy: 1448, hm: 3, start: '2026-08-14', source: 'https://www.dar-alifta.org/ar/articles/details/12309' },
  { hy: 1448, hm: 4, start: '2026-09-13', source: 'https://www.dar-alifta.org/ar/articles/details/12415' },
  { hy: 1448, hm: 5, start: '2026-10-12', source: 'https://www.dar-alifta.org/ar/articles/details/12468' },
  { hy: 1448, hm: 6, start: '2026-11-11', source: 'https://www.dar-alifta.org/ar/articles/details/12529' },
  { hy: 1448, hm: 7, start: '2026-12-10', source: 'https://www.dar-alifta.org/ar/articles/details/12627' }
]
