import { fareDisplay, fareAmountChunks } from '../utils/fareDisplay'
import { busProvenanceKey, busProvenanceRowText } from '../utils/provenance.js'
import { busBadgeNumber } from '../utils/busBadge.js'
import { printedRouteForBusRow } from '../utils/cairoPrinted.js'
import { arDate } from '../utils/dateFormat'

// An amount that is only digits and separators prints left to right, so «25 - 13» cannot come out
// as «13 - 25» in an RTL line. An amount with words in it keeps the paragraph's own direction.
const NUMERIC_ONLY = /^[\d\s.\-–—/×:]+$/u

// Which day a date under a price is. fareDisplay says the kind, and the label follows the kind alone.
const FARE_DATE_LABEL = { document: 'الوثيقة بتاريخ ', read: 'اتقرأت ', review: 'مراجعة ' }

// A document date is printed unless the document's own stamp already printed that same day.
const showFareDate = fare => !!fare.date && !(fare.dateKind === 'document' && fare.documentStamp)

// The fare cell for one bus row. The document and its date print on the row itself, never behind a
// tap, and a fare never prints without them. A reviewed fare carries its review date instead.
// The amount is pinned so a fare pair never breaks across two lines: a split price reads as two prices.
export function BusFare({ row }) {
  const fare = fareDisplay(row)
  const sourced = fare.state === 'sourced' || fare.state === 'reviewed'
  // The parts are told apart by weight, colour and space, not by a middle dot. A separator glyph
  // can be left stranded at a line edge at some width; a separator that does not exist cannot.
  // Every part still has a real space beside it, so a line breaks between parts and never inside
  // one: the date and «المصدر» are nowrap, so neither can be cut in half.
  return (
    <span className="min-w-0 text-xs font-bold text-brand">
      {fare.amount
        ? fareAmountChunks(fare.amount).map((chunk, i) => (
            <span key={i}>
              {i > 0 ? ' ' : ''}
              {chunk.pin
                ? <bdi dir={NUMERIC_ONLY.test(chunk.text) ? 'ltr' : undefined} className="whitespace-nowrap">{chunk.text}</bdi>
                : chunk.text}
            </span>
          ))
        // No amount means no price: the row says which it is, in plain grey, and never a number.
        : <span data-testid="bus-fare-state" className="font-normal text-slate-500 dark:text-slate-400">{fare.text}</span>}
      {sourced && (
        <>
          {' '}
          <span data-testid="bus-fare-source" className="ms-1 font-normal text-slate-500 dark:text-slate-400">
            {fare.label ? <>{fare.label}{' '}</> : null}
            {/* The document's own day, then the day the fare itself was read or reviewed. Every day says which
                day it is, and the words come from the kind of day, never from whatever sits beside it: a read day
                printed bare under a price is read as the document's own day, which is a claim about the document
                that nobody made. When the document's stamp already says the document's day, the document date is
                not printed a second time in another shape. */}
            {fare.documentStamp ? <span data-testid="bus-fare-document-date" className="whitespace-nowrap">الوثيقة آخر تحديث {fare.documentStamp}{' '}</span> : null}
            {showFareDate(fare)
              ? <>{FARE_DATE_LABEL[fare.dateKind] ? <span className="whitespace-nowrap">{FARE_DATE_LABEL[fare.dateKind]}</span> : null}<bdi dir="auto" className="whitespace-nowrap">{arDate(fare.date)}</bdi>{' '}</>
              : null}
            {fare.source ? <a href={fare.source} target="_blank" rel="noreferrer" className="whitespace-nowrap underline">المصدر</a> : null}
          </span>
        </>
      )}
    </span>
  )
}

// Which operator the line belongs to, printed beside the number. Two operators can number a line the
// same way, so the number on its own does not say whose line this is: the operator travels with it.
export function BusOperator({ row }) {
  const operator = String(row?.type || '').trim() || 'نقل جماعي'
  // Some rows carry the operator's own name inside the badge text, and printing it again beside the
  // same words reads as a stutter. The operator appears once on every card either way.
  if (String(busBadgeNumber(row)).includes(operator)) return null
  return (
    <span data-testid="bus-operator" className="min-w-0 line-clamp-2 text-xs font-semibold leading-4 text-slate-500 dark:text-slate-400">
      {operator}
    </span>
  )
}

// What the operator's own document prints for this line, and the page it is on. A CTA row whose number
// the document does not print gets nothing here rather than another line's path. When the catalog text
// and the printed text are the same after folding, the block says so instead of repeating the path.
export function BusPrintedRoute({ row }) {
  const printed = printedRouteForBusRow(row)
  if (!printed) return null
  return (
    <div data-testid="bus-printed" className="space-y-1 rounded-xl border border-softgray bg-paper px-2 py-1.5 text-xs leading-5 text-slate-600 dark:border-night-line dark:bg-night dark:text-slate-300">
      <p className="font-bold text-slate-500 dark:text-slate-400">
        كما ورد في المستند{' · '}
        صفحة <bdi dir="ltr">{printed.page}</bdi>
        {printed.printedNumberDiffers ? <> {' · '}رقم مطبوع <bdi dir="ltr">{printed.printedNumber}</bdi></> : null}
      </p>
      {printed.pathDiffersFromCatalog
        ? <p>{printed.path}</p>
        : <p className="text-slate-500 dark:text-slate-400">المسار المطبوع مطابق للمسار أعلاه.</p>}
    </div>
  )
}

// Everything the printed fare did not say on the row: the note the document printed around the
// amount, and the source note already on the row. The row stays short, nothing is lost.
// One line per printed line of the transport authority: the number, the fare, and where it goes. The printed route,
// the document and the warning behind it sit behind «التفاصيل», because 149 expanded cards is a wall nobody reads.
export function CompactBusRow({ row }) {
  const printed = printedRouteForBusRow(row)
  const page = printed?.page || row?.documentPage
  return (
    <div data-testid="bus-compact" className="rounded-2xl border border-softgray bg-paper p-2.5 text-xs dark:border-night-line dark:bg-night">
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <span className="flex min-w-0 flex-1 items-center gap-1.5"><BusBadge row={row}/><BusOperator row={row}/></span>
        <BusFare row={row}/>
      </div>
      <p className="mt-1 truncate text-xs text-slate-600 dark:text-slate-300">{row.from} {'←'} {row.to}</p>
      <details className="mt-1 text-xs">
        <summary className="cursor-pointer font-bold text-slate-600 dark:text-slate-300">التفاصيل</summary>
        <p className="mt-1 leading-5 text-slate-600 dark:text-slate-300">{row.route}</p>
        <p className="mt-1 leading-5 text-slate-500 dark:text-slate-400">
          كما ورد في المستند{page ? <> {'· '}صفحة <bdi dir="ltr">{page}</bdi></> : null}
          {' · '}<a href={row.source} target="_blank" rel="noreferrer" className="underline">المصدر</a>
          {row.sourceDocumentDate ? <> {'· '}<bdi dir="auto" className="whitespace-nowrap">{arDate(row.sourceDocumentDate)}</bdi></> : null}
          {row.readAt ? <> {'· '}اتقرأ <bdi dir="auto" className="whitespace-nowrap">{arDate(row.readAt)}</bdi></> : null}
          {' · '}مسار في وثيقة مؤرخة، مش تأكيد تشغيل حالي.
        </p>
      </details>
    </div>
  )
}

export function BusFareDetails({ row }) {
  const fare = fareDisplay(row)
  const note = String(fare.note || '').trim()
  const sourceNote = String(row?.fareSourceNote || '').trim()
  if (!note && !sourceNote) return null
  return (
    <details className="text-xs text-slate-500 dark:text-slate-400">
      <summary className="min-h-11 cursor-pointer font-bold">عن المصدر</summary>
      {note && <p data-testid="bus-fare-note" className="mt-1 leading-5">{note}</p>}
      {sourceNote && <p className="mt-1 leading-5">{sourceNote}</p>}
    </details>
  )
}

// The route as the document gave it: ordered stops where the page had them, the two endpoints where
// it did not. A row is never given stops it does not have, and never dressed up as a corridor.
export function BusRouteDetail({ row }) {
  const stops = Array.isArray(row?.stops) ? row.stops.filter(Boolean) : []
  if (stops.length >= 2) {
    return <p data-testid="bus-stops" className="text-xs text-slate-500 dark:text-slate-400">المواقف: {stops.join(' ← ')}</p>
  }
  if (row?.endpointsOnly && row?.from && row?.to) {
    return <p data-testid="bus-endpoints" className="text-xs text-slate-500 dark:text-slate-400">{row.from} ← {row.to}</p>
  }
  return null
}

// A row that came from a governorate document says which document, and links it.
export function BusDocument({ row }) {
  if (!row?.documentRow || !row?.source) return null
  // Same rule as the fare cell: the parts are separated by space and weight, never by a glyph,
  // so nothing can strand at a line edge. The source link stays whole.
  return (
    <p data-testid="bus-document" className="text-xs text-slate-500 dark:text-slate-400">
      <span className="me-1">وثيقة محافظة الجيزة</span>{' '}
      {row.documentTitle ? <span className="block font-medium">{row.documentTitle}</span> : null}
      {row.company ? <span className="block">{row.company}</span> : null}
      <a href={row.source} target="_blank" rel="noreferrer" className="whitespace-nowrap underline">المصدر</a>
    </p>
  )
}

// The one sentence a run of cards shares, printed once above the run. It spans the grid so it reads
// as a heading for what follows rather than as part of one card.
export function BusProvenanceGroup({ note }) {
  if (!note) return null
  return (
    <p data-testid="bus-provenance-group" className="col-span-full px-1 text-xs font-semibold leading-5 text-slate-500 dark:text-slate-400">
      {note}
    </p>
  )
}

// What this card itself says about its provenance. Under a group note the card prints the short
// marker; standing alone, or in a mixed run, it prints the full sentence.
export function BusProvenanceNote({ row, grouped }) {
  if (busProvenanceKey(row) === 'none') return null
  return (
    <p data-testid="bus-provenance-note" className="text-xs text-slate-500 dark:text-slate-400">
      {busProvenanceRowText(row, grouped)}
    </p>
  )
}

// The badge itself. A published line number prints as it is; a document row index prints the kind of
// service instead, because an ordinal we generated must not look like a number the ministry printed.
export function BusBadge({ row }) {
  return (
    <span data-testid="bus-badge" className="shrink-0 whitespace-nowrap rounded-lg bg-nile px-2 py-0.5 text-center text-xs font-extrabold leading-4 text-brass" dir="ltr">
      {busBadgeNumber(row)}
    </span>
  )
}

// A route that no official source supports says so on the card, in the same place and the same weight
// as the other caveats. Labelling it is worth nothing if the label cannot be seen.
export function BusSourceStatus({ row }) {
  if (row?.sourceStatus !== 'unsourced') return null
  return (
    <p data-testid="bus-unsourced" className="text-xs text-amber-800 dark:text-amber-200">
      مسار بلا مصدر رسمي مسجّل، مش من صفحات الأحياء ولا من وثائق المحافظة.
    </p>
  )
}
