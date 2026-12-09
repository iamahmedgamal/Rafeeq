// The 149 lines of the Cairo public-transport authority sit in the bundle with the printed document that carries
// each fare, and no screen ever showed them: the bus picker only ever read the collective-company catalog. They join
// it here, one row per line, and every row keeps the document it was read from and the day it was read. A row that
// cannot name a source and a date is left out rather than printed as a fare with nothing behind it.
import { CAIRO_BUS_TARIFF_LINES } from '../data/cairoBusTariffLines.js'
import { normalizeTransitFares } from './transitFarePublication.js'

const DAY = /^\d{4}-\d{2}-\d{2}$/
const httpsUrl = value => /^https:\/\/[^\s]+$/i.test(String(value || '').trim())
const day = value => (DAY.test(String(value || '')) ? String(value) : '')

// The dashboard publishes a fare and the day it read the document; the bundle keeps the printed document and its
// date. A published row replaces the fare of its own line only, and a publication that the gate refuses leaves every
// bundled fare exactly as it was, so a bad publish can never blank a price.
export function cairoTariffBusRows(published, bundled = CAIRO_BUS_TARIFF_LINES) {
  const document = normalizeTransitFares(published)
  const publishedByKey = new Map((document?.rows || []).map(row => [row.key, row]))
  const rows = []
  for (const row of Array.isArray(bundled) ? bundled : []) {
    const key = String(row?.id || '').trim()
    const lineNo = String(row?.lineNo || '').trim()
    const printed = String(row?.tariff || '').trim()
    if (!key || !lineNo || !/\d/.test(printed) || !row?.from || !row?.to || !row?.route) continue
    const own = publishedByKey.get(key)
    const documentSource = httpsUrl(row.sourceUrl) ? String(row.sourceUrl).trim() : httpsUrl(row.source) ? String(row.source).trim() : ''
    const source = own ? own.source : documentSource
    const readAt = own ? own.checkedAt : day(row.reviewedAt)
    // The document's own date and the day we read it answer different questions, so they live in different
    // fields. A fare the dashboard published has no document date of its own until the dashboard records one:
    // putting the read day here dated the document by the day we opened it.
    const documentDate = own ? '' : day(row.sourceDocumentDate)
    const fareDate = own ? readAt : documentDate
    if (!source || !fareDate) continue
    rows.push({
      id: 'cta_' + key,
      no: String(row.no || '').trim() || 'هيئة النقل العام ' + lineNo,
      from: row.from,
      to: row.to,
      route: row.route,
      type: row.type || 'هيئة النقل العام (CTA)',
      fare: own ? own.fare : printed + ' ج.م',
      fareSourceLabel: own ? 'قراءة' : 'طبعة',
      source,
      sourceDocumentDate: documentDate,
      sourceDocumentTitle: row.sourceDocumentTitle || '',
      sourceDocumentIssuer: row.sourceDocumentIssuer || '',
      documentPage: row.documentPage ?? '',
      readAt,
      currentOperationConfirmed: false,
      note: [own?.note || '', readAt ? 'قُرئت ' + readAt : ''].filter(Boolean).join(' · '),
      // 149 cards of full printed routes is a wall, not a list. These rows print one short line and keep the rest
      // behind «التفاصيل».
      compact: true,
    })
  }
  return rows
}
