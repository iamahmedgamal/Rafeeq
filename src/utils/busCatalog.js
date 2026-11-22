import { isValidHttpsUrl, isValidIsoDate } from './dataValidation.js'

// Only an exact, unambiguous collective-company row can be replaced. A number
// from another operator, or a similar label, never binds an identity.
export function mergeBusCatalog(bundled = [], remote = []) {
  const rows = bundled.map(row => ({ ...row }))
  const targets = new Map()
  for (const item of remote) if (item?.targetNo !== undefined) targets.set(item.targetNo, (targets.get(item.targetNo) || 0) + 1)
  for (const item of remote) {
    if (!item || item.type !== 'bus') continue
    if (item.targetNo !== undefined) {
      if (typeof item.targetNo !== 'string' || !/^نقل جماعي (?:\d{1,4}|G[12])$/.test(item.targetNo) || item.no !== item.targetNo || typeof item.route !== 'string' || !item.route.trim() || item.route.length > 450 || !isValidHttpsUrl(item.source) || !isValidIsoDate(item.sourceDocumentDate) || Date.parse(item.sourceDocumentDate) > Date.now() || targets.get(item.targetNo) !== 1) continue
      const matches = rows.map((row,index)=>row.no===item.targetNo?index:-1).filter(index=>index>=0)
      if (matches.length !== 1) continue
      const index = matches[0]
      // Route-only correction cannot inherit a historic fare/schedule/pin as a
      // newly reviewed claim. Existing other records and local trip logs stay.
      if (typeof rows[index].sourceDocumentDate === 'string' && rows[index].sourceDocumentDate > item.sourceDocumentDate) continue
      const route = item.route.trim(), stops = route.split(/\s+[–−—]\s+/)
      rows[index] = { ...rows[index], from: stops[0], to: stops.at(-1), route, source: item.source, sourceDocumentDate: item.sourceDocumentDate, reviewedAt: item.verifiedAt || '', currentOperationConfirmed: false, fareVerifiedAt: undefined }
    } else rows.push(item)
  }
  return rows
}
