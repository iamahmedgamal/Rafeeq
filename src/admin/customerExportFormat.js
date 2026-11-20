import { csvCell } from '../utils/csvCell.js'

const CSV_HEADERS = ['kind', 'section', 'collection', 'path', 'id', 'uid', 'email', 'date', 'status', 'amount', 'currency', 'data_json']
const line = values => values.map(csvCell).join(',') + '\r\n'

export function createExportWriter(format, metadata) {
  let started = false
  const counts = {}
  return {
    start: format === 'csv' ? '\uFEFF' + line(CSV_HEADERS) + line(['metadata', '', '', '', '', '', '', '', '', '', '', JSON.stringify(metadata)])
      : `{"metadata":${JSON.stringify(metadata)},"records":[`,
    page(page) {
      const { section, collection, records } = page
      counts[collection] = (counts[collection] || 0) + records.length
      return records.map(record => {
        const { data } = record
        if (format === 'csv') return line([
          'record', section, collection, record.path, record.id, data.uid ?? data.u ?? data.reporterUid ?? data.createdBy ?? '',
          data.email ?? '', data.createdAt ?? data.ts ?? data.firstSeen ?? data.at ?? '', data.status ?? '', data.amount ?? '', data.currency ?? '', JSON.stringify(data)
        ])
        const encoded = (started ? ',' : '') + JSON.stringify({ section, collection, ...record })
        started = true
        return encoded
      }).join('')
    },
    finish(partial = false) {
      const summary = { counts, total: Object.values(counts).reduce((sum, value) => sum + value, 0), partial }
      return format === 'csv' ? line(['summary', '', '', '', '', '', '', '', '', '', '', JSON.stringify(summary)])
        : `],"summary":${JSON.stringify(summary)}}\n`
    }
  }
}
