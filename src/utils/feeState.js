// What a fee row is allowed to say about its own sourcing. A row may carry a state, and a state always means
// two things on screen: a badge beside the amount and one sentence under the row saying where the number came
// from. A row with no state is the old row: no badge, no sentence, nothing changed. That is what lets this ship
// before the data that uses it, so the no-state path must stay byte-identical to the markup it replaces.
//
// price is never prose: a figure, «بدون رسوم», or empty. A row with no published figure carries the sentence in
// verdictText instead of inventing a number.
export const FEE_STATES = {
  current: {
    badge: 'سعر منشور',
    line: 'السعر ده منشور على صفحة الجهة نفسها، ومفيش تاريخ نقدر نعرضه معاه.'
  },
  reported: {
    badge: 'منقول من تقرير',
    line: 'السعر ده مش منشور على صفحة رسمية؛ جايبينه من تقرير بتاريخه.'
  },
  undated: {
    badge: 'صفحة بلا تاريخ',
    line: 'الأرقام دي من صفحة الجهة نفسها، والصفحة مش منزّلة تاريخ تحديث، فمش بنقدر نقول إنها سارية النهارده.'
  },
  conflict: {
    badge: 'مصادر مختلفة',
    line: 'فيه أكتر من رقم من مصادر مختلفة، وكل رقم معروض بتاريخه؛ مفيش رقم واحد نختاره.'
  },
  not_published: {
    badge: 'مفيش تعريفة منشورة',
    line: 'مفيش تعريفة منشورة، والرسم بيتحدد جوه الطلب أو في المكتب.'
  },
  unconfirmed: {
    badge: 'مصدر واحد',
    line: 'الرقم ده من مصدر واحد ولسه ما اتأكدش من مصدر تاني.'
  }
}

// A date the row can actually print, and which kind of date it is. A price may be dated by the page's own update
// stamp, by the statement or document it was published in, or by the day the tariff it states took effect; those are
// three different claims about three different things, so the sentence names the one it holds. An effective date is
// a fact about the tariff, not about the page: «التعريفة سارية من أبريل 2026» does not say the page was edited, and
// a row that printed it as an update stamp would claim something nobody published. A date that is missing or
// malformed prints nothing: the row says it has no date rather than borrowing one.
function printedSourceDate(row) {
  const raw = row && typeof row.sourceDate === 'string' ? row.sourceDate.trim() : ''
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw)
  if (!m) return null
  const month = Number(m[2])
  const day = Number(m[3])
  if (month < 1 || month > 12 || day < 1 || day > 31) return null
  const kind = row.sourceDateKind === 'update' ? 'update' : row.sourceDateKind === 'effective' ? 'effective' : 'statement'
  return { text: `${day}/${month}/${m[1]}`, kind }
}

// The badge names the kind of date the row holds, because that is the difference a reader needs before they trust
// the number: a page they can re-open today, a document they can read, or a tariff that came into force on a day.
// Only the effective kind needs its own badge; the other two are both «سعر منشور» and differ in the sentence.
const CURRENT_BADGE = {
  effective: 'سارية من'
}

const CURRENT_LINE = {
  update: d => `السعر ده منشور على صفحة الجهة نفسها، والصفحة منزّلة تاريخ تحديث ${d}.`,
  statement: d => `السعر ده منشور في بيان أو مستند بتاريخ ${d}، مش تاريخ تحديث الصفحة.`,
  effective: d => `السعر ده ساري من ${d} حسب الجهة اللي نشرته، والصفحة نفسها مش منزّلة تاريخ تحديث.`
}

// A state the map does not know is treated as no state at all: an unknown key must never render a wrong badge.
// The row still shows its amount and label, exactly as it does today.
export function feeStateOf(row) {
  const key = row && row.state
  const entry = key && Object.hasOwn(FEE_STATES, key) ? FEE_STATES[key] : null
  if (!entry) return null
  // The date decides the badge even when the row speaks for itself: a row whose own sentence names its authority
  // still has to be badged with the kind of date it holds, or the badge would say «سعر منشور» about a tariff the
  // page never claims to have published today.
  const dated = key === 'current' ? printedSourceDate(row) : null
  const badge = (dated && CURRENT_BADGE[dated.kind]) || entry.badge
  const verdict = typeof row.verdictText === 'string' ? row.verdictText.trim() : ''
  if (verdict) return { badge, line: verdict }
  if (dated) return { badge, line: CURRENT_LINE[dated.kind](dated.text) }
  return { badge, line: entry.line }
}

// A row whose source could not be reached keeps its URL in the data for the audit, but the screen must not offer
// it as something to tap: a dead link is a promise the row cannot keep.
export function feeSourceHref(row) {
  if (!row || row.sourceReachable === false) return null
  // The corpus puts a row's own page in source; sourceUrl is the older spelling and stays as the fallback so a row
  // that already worked keeps working. A row whose source cannot be opened offers nothing rather than a dead link.
  // verdictSource is where a row's sentence puts the page it rests on when the citation belongs to the verdict
  // rather than to the fee. It is read last, so a real source still wins, and it is a key the repair and
  // overlayVariants both leave alone.
  for (const candidate of [row.source, row.sourceUrl, row.verdictSource]) {
    const url = typeof candidate === 'string' ? candidate.trim() : ''
    if (/^https:\/\//.test(url)) return url
  }
  return null
}
