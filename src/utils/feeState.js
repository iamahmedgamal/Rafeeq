// What a fee row is allowed to say about its own sourcing. A row may carry a state, and a state always means two
// things on screen: a badge beside the amount and one sentence under the row saying where the number came from.
// A row with no state, or with a state this map does not know, is shown as `unconfirmed` - «مصدر واحد» and its
// sentence - and not as a bare amount (Ahmed, 21 Dec 2026: an amount with no badge and no sentence reads exactly like a
// price someone verified, so a number the app cannot vouch for must never look vouched for). Nothing is written to the
// data for this: it is how the row is shown, not a rewrite of the row.
//
// price is never prose: a figure, «بدون رسوم», or empty. A row with no published figure carries the sentence in
// verdictText instead of inventing a number.
// A current price always prints the date it holds, and the sentence says which kind of date it is (Main, 13 Dec:
// a current price without the date it was read is the failure this whole state system exists to stop). The read
// date is ours, the update stamp is the authority's, and a statement date is neither, so each gets its own wording.
const CURRENT_LINE = {
  update: d => `السعر ده منشور على صفحة الجهة نفسها، ومكتوب فيها تاريخ تحديث ${d}.`,
  statement: d => `السعر ده منشور في بيان أو مستند بتاريخ ${d}، مش تاريخ تحديث الصفحة.`
}
const CURRENT_NO_DATE = 'السعر ده منشور على صفحة الجهة نفسها، ومفيش تاريخ مسجل عندنا نعرضه معاه.'
const STALE_NO_DATE = 'مقروء من صفحة الجهة، والتاريخ مش مسجل عندنا، فمش بنقدر نقول إنه سعره النهارده.'

export const FEE_STATES = {
  // Five states, five different truths, five different sentences (Main, 13 Dec). A reader must be able to tell a
  // figure we read today from one we read once and cannot re-check, from an archived page, from an authority that
  // publishes no fee at all, from a page we could not open. Before this they all landed on one sentence, and the
  // not_published one promised a number that the row itself said does not exist.
  current: {
    badge: 'سعر منشور',
    // The default line is only ever shown to a row that records no date at all, so it says that instead of
    // pretending to a date. A row that holds a date prints it, named as the kind of date it is.
    line: CURRENT_NO_DATE
  },
  stale_read: {
    badge: 'آخر قراءة',
    // The default sentence is the one a row with no recorded read date can honestly print; a row that holds a date
    // prints it in the dated variant below.
    line: STALE_NO_DATE
  },
  archived: {
    badge: 'نسخة محفوظة',
    line: 'الرقم من نسخة محفوظة من صفحة الجهة، مش من الصفحة الحية.'
  },
  not_published: {
    badge: 'الجهة مش ناشرة',
    line: 'فتحنا صفحة الجهة، ومفيش عليها رسم للبند ده.'
  },
  // «مفيش رسم بطبيعته» is not «الجهة مش ناشرة»: a donation or a free registration has no fee by what it is, and a
  // fee that exists but is unpublished is the opposite problem. Printing one label for both told a reader that a free
  // service was hiding its price (19 Dec 2026, after reading the two donation pages).
  no_fee_by_nature: {
    badge: 'مفيش رسم بطبيعته',
    line: 'الخدمة دي مالهاش رسم بطبيعتها، مش إن الجهة مش ناشرة الرسم.'
  },
  unreadable: {
    badge: 'الصفحة مش بتفتح',
    line: 'مش قادرين نقرا صفحة الجهة دلوقتي، فمفيش رقم نعرضه.'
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

// Two different dates, kept apart (Main, 13 Dec). The read date is when we looked; the page's update date is
// when the authority changed it. They only coincide when they happen to be the same day, so the sentence says
// the read date first and adds the page's own update date only when the row records one. A row with no recorded
// read date cannot claim one: it takes the second state's wording instead of a date we invent.
function printedReadDate(row, opts) {
  const raw = (opts && typeof opts.readAt === 'string' && opts.readAt.trim())
    || (row && typeof row.readAt === 'string' && row.readAt.trim())
    || ''
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw)
  if (!m) return null
  return `${Number(m[3])}/${Number(m[2])}/${m[1]}`
}
const pageUpdatedOf = row => (row && row.sourceDateKind === 'update' ? printedSourceDate(row) : null)
const withPage = (read, page) => page ? `قرأناه في ${read}، والصفحة محدّثة بتاريخ ${page.text}.` : `قرأناه في ${read}.`
const staleLine = (read, page) => (page
  ? `قرأناه في ${read}، والصفحة محدّثة بتاريخ ${page.text}، بس مش متاحة عندنا دلوقتي عشان نتأكد من الرقم تاني.`
  : `قرأناه في ${read}، بس الصفحة مش متاحة عندنا دلوقتي عشان نتأكد من الرقم تاني.`)
const ARCHIVED_LINE = d => `الرقم من نسخة محفوظة من صفحة الجهة بتاريخ ${d}، مش من الصفحة الحية.`

// A row that carries a written note instead of a figure still needs one of the five badges, so a reader can tell
// what kind of absence they are looking at. The note itself stays the sentence; the badge is the closest state, and
// there is never a sixth one (Main, 13 Dec).
export function closestStateForNote(note) {
  const t = String(note || '')
  if (/مش قادر|مقدرناش|مش متاح|مش بتفتح|تعذر|مش مفتوح/.test(t)) return 'unreadable'
  if (/أرشيف|نسخة محفوظة|محفوظة من صفحة/.test(t)) return 'archived'
  if (/تقرير|صحف/.test(t)) return 'reported'
  return 'not_published'
}

// 21 Dec 2026 (Ahmed): a row whose state is missing or unknown used to render as no state at all - the amount with no
// badge and no sentence, which reads exactly like a price someone verified. A number the app cannot vouch for must never
// look vouched for, so the fallback is `unconfirmed`, the one state that says the least and claims the least. Nothing is
// written to the data: this is how a stateless row is shown, not a rewrite of the row.
export function feeStateOf(row, opts = {}) {
  const key = row && row.state
  const known = key && Object.hasOwn(FEE_STATES, key) ? key : null
  const entry = FEE_STATES[known || 'unconfirmed']
  if (!known) {
    const verdict = typeof row?.verdictText === 'string' ? row.verdictText.trim() : ''
    return { badge: entry.badge, line: verdict || entry.line }
  }
  const verdict = typeof row.verdictText === 'string' ? row.verdictText.trim() : ''
  if (verdict) return { badge: entry.badge, line: verdict }
  if (key === 'current' || key === 'stale_read' || key === 'archived') {
    const read = printedReadDate(row, opts)
    const page = pageUpdatedOf(row)
    if (key === 'archived') {
      const snap = printedSourceDate(row)
      return { badge: entry.badge, line: snap ? ARCHIVED_LINE(snap.text) : entry.line }
    }
    if (key === 'current') {
      if (read) return { badge: entry.badge, line: withPage(read, page) }
      // No read date on the row: print the date it does hold rather than dropping it, and name that date for what
      // it is. Only a row with no date at all falls through to the sentence that says so.
      const own = printedSourceDate(row)
      if (own) return { badge: entry.badge, line: CURRENT_LINE[own.kind](own.text) }
      return { badge: entry.badge, line: CURRENT_NO_DATE }
    }
    if (!read) return { badge: FEE_STATES.stale_read.badge, line: STALE_NO_DATE }
    return { badge: entry.badge, line: staleLine(read, page) }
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
