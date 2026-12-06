import { fareDisplay } from '../utils/fareDisplay'
import { dmy } from '../utils/dateFormat'

// The fare cell for one bus row. The document and its date print on the row itself, never behind a
// tap, and a fare never prints without them. A reviewed fare carries its review date instead.
export function BusFare({ row }) {
  const fare = fareDisplay(row)
  const sourced = fare.state === 'sourced' || fare.state === 'reviewed'
  return (
    <span className="text-xs font-bold text-brand">
      {row?.type || 'نقل جماعي'} · {fare.text}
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
