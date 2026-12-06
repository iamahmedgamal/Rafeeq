import { fareDisplay, fareAmountChunks } from '../utils/fareDisplay'
import { dmy } from '../utils/dateFormat'

// An amount that is only digits and separators prints left to right, so «25 - 13» cannot come out
// as «13 - 25» in an RTL line. An amount with words in it keeps the paragraph's own direction.
const NUMERIC_ONLY = /^[\d\s.\-–—/×:]+$/u

// The fare cell for one bus row. The document and its date print on the row itself, never behind a
// tap, and a fare never prints without them. A reviewed fare carries its review date instead.
// The amount is pinned so a fare pair never breaks across two lines: a split price reads as two prices.
export function BusFare({ row }) {
  const fare = fareDisplay(row)
  const sourced = fare.state === 'sourced' || fare.state === 'reviewed'
  return (
    <span className="min-w-0 text-xs font-bold text-brand">
      {row?.type || 'نقل جماعي'} ·{' '}
      {fareAmountChunks(fare.amount).map((chunk, i) => (
        <span key={i}>
          {i > 0 ? ' ' : ''}
          {chunk.pin
            ? <bdi dir={NUMERIC_ONLY.test(chunk.text) ? 'ltr' : undefined} className="whitespace-nowrap">{chunk.text}</bdi>
            : chunk.text}
        </span>
      ))}
      {sourced && (
        <span data-testid="bus-fare-source" className="font-normal text-slate-500 dark:text-slate-400">
          {fare.label ? ` · ${fare.label}` : ''}
          {fare.date ? <> · <bdi dir="ltr" className="whitespace-nowrap">{dmy(fare.date)}</bdi></> : ''}
          {fare.source ? <> · <a href={fare.source} target="_blank" rel="noreferrer" className="underline">المصدر</a></> : ''}
        </span>
      )}
    </span>
  )
}

// Everything the printed fare did not say on the row: the note the document printed around the
// amount, and the source note already on the row. The row stays short, nothing is lost.
export function BusFareDetails({ row }) {
  const fare = fareDisplay(row)
  const note = String(fare.note || '').trim()
  const sourceNote = String(row?.fareSourceNote || '').trim()
  if (!note && !sourceNote) return null
  return (
    <details className="text-xs text-slate-500 dark:text-slate-400">
      <summary className="cursor-pointer font-bold">عن المصدر</summary>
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
  return (
    <p data-testid="bus-document" className="text-xs text-slate-500 dark:text-slate-400">
      وثيقة محافظة الجيزة{row.documentTitle ? ` · ${row.documentTitle}` : ''}
      {row.company ? ` · ${row.company}` : ''}
      {' · '}
      <a href={row.source} target="_blank" rel="noreferrer" className="underline">المصدر</a>
    </p>
  )
}
