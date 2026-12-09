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
    // Ahmed, 9 Dec: a blank beside a fee row reads as neglect. The row says where the amount comes from instead.
    badge: 'مفيش تعريفة منشورة',
    line: 'الرسم على المنصة الرسمية، وبيظهر قبل الدفع.'
  },
  unconfirmed: {
    badge: 'مصدر واحد',
    line: 'الرقم ده من مصدر واحد ولسه ما اتأكدش من مصدر تاني.'
  }
}

// A date the row can actually print, and which kind of date it is. A price may be dated by the page's own update
// stamp, or by the statement or document it was published in; those are not the same claim, so the sentence names
// the one it holds. A date that is missing or malformed prints nothing: the row says it has no date rather than
// borrowing one.
function printedSourceDate(row) {
  const raw = row && typeof row.sourceDate === 'string' ? row.sourceDate.trim() : ''
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw)
  if (!m) return null
  const month = Number(m[2])
  const day = Number(m[3])
  if (month < 1 || month > 12 || day < 1 || day > 31) return null
  return { text: `${day}/${month}/${m[1]}`, kind: row.sourceDateKind === 'update' ? 'update' : 'statement' }
}

const CURRENT_LINE = {
  update: d => `السعر ده منشور على صفحة الجهة نفسها، والصفحة منزّلة تاريخ تحديث ${d}.`,
  statement: d => `السعر ده منشور في بيان أو مستند بتاريخ ${d}، مش تاريخ تحديث الصفحة.`
}

// A state the map does not know is treated as no state at all: an unknown key must never render a wrong badge.
// The row still shows its amount and label, exactly as it does today.
export function feeStateOf(row) {
  const key = row && row.state
  const entry = key && Object.hasOwn(FEE_STATES, key) ? FEE_STATES[key] : null
  if (!entry) return null
  const verdict = typeof row.verdictText === 'string' ? row.verdictText.trim() : ''
  if (verdict) return { badge: entry.badge, line: verdict }
  if (key === 'current') {
    const dated = printedSourceDate(row)
    if (dated) return { badge: entry.badge, line: CURRENT_LINE[dated.kind](dated.text) }
  }
  return { badge: entry.badge, line: entry.line }
}

// A row whose source could not be reached keeps its URL in the data for the audit, but the screen must not offer
// it as something to tap: a dead link is a promise the row cannot keep.
// The corpus puts a row's own page in source; sourceUrl is the older spelling and stays as the fallback so a row
// that already worked keeps working. verdictSource is where a row's sentence puts the page it rests on when the
// citation belongs to the verdict rather than to the fee. It is read last, so a real source still wins, and it is a
// key the repair and overlayVariants both leave alone.
function sourceUrlOf(row) {
  if (!row) return ''
  for (const candidate of [row.source, row.sourceUrl, row.verdictSource]) {
    const url = typeof candidate === 'string' ? candidate.trim() : ''
    if (/^https:\/\//.test(url)) return url
  }
  return ''
}

export function feeSourceHref(row) {
  // A row whose source cannot be opened offers nothing rather than a dead link.
  if (!row || row.sourceReachable === false) return null
  return sourceUrlOf(row) || null
}

// A figure that only a news site carries is not a published tariff. A reader acting on it is acting on a number the
// authority never published, so the row is not read as a fee at all: the service says instead that no fee is
// officially published. A row is only ever tested by the host it cites, never by its own claim about itself.
const PRESS_HOSTS = /^(?:[a-z0-9-]+\.)*(?:vetogate|almasryalyoum|youm7|masrawy|elwatannews|akhbarelyom|shorouknews|alwafd|mubasher|amwalalghad|elbalad|dostor|tahrirnews|nabd|elfagr|rosaelyoussef|ahram)(?:\.[a-z]{2,6})+$/i
export const NO_PUBLISHED_FEE = { label: 'الرسوم', state: 'not_published', verdictText: 'مفيش تعريفة منشورة رسميًا' }
export function pressSourcedFee(row) {
  const url = sourceUrlOf(row)
  if (!url) return false
  try {
    return PRESS_HOSTS.test(new URL(url).hostname)
  } catch {
    return false
  }
}
// What the app reads as a service's fees. A service whose only figures come from press coverage keeps its row count
// honest: one row that says the fee is not published, rather than a number nobody official ever printed.
export function feeRowsForReader(rows) {
  const list = Array.isArray(rows) ? rows : []
  if (!list.some(pressSourcedFee)) return list
  const kept = list.filter(row => !pressSourcedFee(row))
  return kept.length ? kept : [NO_PUBLISHED_FEE]
}
