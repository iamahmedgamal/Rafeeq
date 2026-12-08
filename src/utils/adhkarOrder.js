// The order the adhkar sections are listed in.
//
// Ahmed said the row of sections «مش الطف» and left the order to us. Two readings were open: order them
// by the day, or by importance. Importance needs a ranking of rewards, and nothing in this repo holds one,
// so ordering by it would mean the app inventing a religious ranking. The day is a fact the app already
// computes: the tab opens on the set that is due now, from the person's own Fajr and Maghrib
// (adhkarPeriod.js). So the row follows the day, and the set that is due is lifted to the front. Only the
// two clock sets trade places, so the row does not reshuffle when the period changes.
export const ADHKAR_DAY_ORDER = [
  'أذكار الصباح', // Fajr to Maghrib
  'أذكار المساء', // Maghrib to Fajr
  'أذكار بعد الصلاة', // after every prayer, all day
  'أذكار النوم والاستيقاظ',
  'أذكار اليوم والليلة',
  'الاستخارة وأدعية الحاجة والفرج',
  'أذكار السفر والمنزل والطعام',
  'الرقية والأدعية النبوية'
]

// A set added from the admin panel is not in the day order. It keeps the order it arrived in and sits
// after the known ones, so an added set never pushes itself to the top of the row.
export function orderAdhkarSections(cats, due) {
  const list = Array.isArray(cats) ? cats.filter(c => typeof c === 'string' && c) : []
  const rank = c => {
    const i = ADHKAR_DAY_ORDER.indexOf(c)
    return i === -1 ? ADHKAR_DAY_ORDER.length : i
  }
  const ordered = list
    .map((c, i) => ({ c, i }))
    .sort((a, b) => rank(a.c) - rank(b.c) || a.i - b.i)
    .map(x => x.c)
  // Only a set the app itself computed as due moves. An unknown or missing name leaves the row alone.
  if (!due || !ordered.includes(due)) return ordered
  return [due, ...ordered.filter(c => c !== due)]
}
