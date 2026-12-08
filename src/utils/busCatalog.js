import { isValidHttpsUrl, isValidIsoDate } from './dataValidation.js'

// Only an exact, unambiguous collective-company row can be replaced. A number
// from another operator, or a similar label, never binds an identity.
export function mergeBusCatalog(bundled = [], remote = []) {
  const rows = bundled.map(row => ({ ...row }))
  // A cloud row that carries the id of a bundled row replaces it whole: an edit made in the dashboard has to show
  // once, on the row it came from, instead of arriving as a second row beside it. Rows without a matching id keep the
  // reviewed correction path below.
  const bundledIndex = new Map()
  rows.forEach((row, index) => { if (typeof row.id === 'string' && row.id) bundledIndex.set(row.id, index) })
  const targets = new Map()
  for (const item of remote) if (item?.targetNo !== undefined) targets.set(item.targetNo, (targets.get(item.targetNo) || 0) + 1)
  for (const item of remote) {
    if (!item || item.type !== 'bus') continue
    if (typeof item.id === 'string' && item.id && bundledIndex.has(item.id)) { rows[bundledIndex.get(item.id)] = { ...item }; continue }
    if (item.targetNo !== undefined) {
      if (typeof item.targetNo !== 'string' || !/^نقل جماعي (?:\d{1,4}|G[12])$/.test(item.targetNo) || item.no !== item.targetNo || typeof item.route !== 'string' || !item.route.trim() || item.route.length > 450 || !isValidHttpsUrl(item.source) || !isValidIsoDate(item.sourceDocumentDate) || Date.parse(item.sourceDocumentDate) > Date.now() || targets.get(item.targetNo) !== 1) continue
      const matches = rows.map((row,index)=>row.no===item.targetNo?index:-1).filter(index=>index>=0)
      if (matches.length !== 1) continue
      const index = matches[0]
      // Route-only correction cannot inherit a historic fare/schedule/pin as a
      // newly reviewed claim. Existing other records and local trip logs stay.
      if (typeof rows[index].sourceDocumentDate === 'string' && rows[index].sourceDocumentDate > item.sourceDocumentDate) continue
      const manual=item.contentEdit?.verification==='unconfirmed'
      if(item.contentEdit&&(!manual||!isValidHttpsUrl(item.contentEdit.sourceUrl)||!isValidIsoDate(item.contentEdit.sourceDate)||Date.parse(item.contentEdit.sourceDate)>Date.now()||!Array.isArray(item.contentEdit.fields)||!item.contentEdit.fields.length||item.contentEdit.fields.some(field=>!['route','note'].includes(field))))continue
      const route = item.route.trim(), stops = route.split(/\s+[–−—]\s+/)
      rows[index] = { ...rows[index], from: stops[0], to: stops.at(-1), route, source: item.source, sourceDocumentDate: item.sourceDocumentDate, reviewedAt: manual?'':item.verifiedAt || '', currentOperationConfirmed: false, fareVerifiedAt: undefined, scheduleVerifiedAt:undefined,...(manual?{contentEdit:item.contentEdit,note:typeof item.note==='string'?item.note:''}:{}) }
    } else rows.push(item)
  }
  return rows
}
