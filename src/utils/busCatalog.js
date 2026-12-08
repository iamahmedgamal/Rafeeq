import { isValidHttpsUrl, isValidIsoDate } from './dataValidation.js'

// Only an exact, unambiguous collective-company row can be replaced. A number
// from another operator, or a similar label, never binds an identity.
export function mergeBusCatalog(bundled = [], remote = []) {
  const rows = bundled.map(row => ({ ...row }))
  // A cloud row can also carry the id of a bundled row. That identity buys it nothing on its own: it goes through the
  // same reviewed correction as a target-number match, keeps every field it does not carry, and a row that fails any
  // check leaves the bundled row exactly as it was.
  const bundledIndex = new Map()
  rows.forEach((row, index) => { if (typeof row.id === 'string' && row.id) bundledIndex.set(row.id, index) })
  const targets = new Map()
  for (const item of remote) if (item?.targetNo !== undefined) targets.set(item.targetNo, (targets.get(item.targetNo) || 0) + 1)

  // Route-only correction cannot inherit a historic fare/schedule/pin as a newly reviewed claim. Existing other
  // records and local trip logs stay. Returns the corrected row, or null when the correction is not allowed.
  const corrected = (local, item) => {
    const targetNo = local.no
    if (typeof targetNo !== 'string' || !/^نقل جماعي (?:\d{1,4}|G[12])$/.test(targetNo)) return null
    if (item.targetNo !== undefined && (item.no !== item.targetNo || item.targetNo !== targetNo || targets.get(item.targetNo) !== 1)) return null
    if (typeof item.route !== 'string' || !item.route.trim() || item.route.length > 450) return null
    if (!isValidHttpsUrl(item.source) || !isValidIsoDate(item.sourceDocumentDate) || Date.parse(item.sourceDocumentDate) > Date.now()) return null
    if (typeof local.sourceDocumentDate === 'string' && local.sourceDocumentDate > item.sourceDocumentDate) return null
    const manual=item.contentEdit?.verification==='unconfirmed'
    if(item.contentEdit&&(!manual||!isValidHttpsUrl(item.contentEdit.sourceUrl)||!isValidIsoDate(item.contentEdit.sourceDate)||Date.parse(item.contentEdit.sourceDate)>Date.now()||!Array.isArray(item.contentEdit.fields)||!item.contentEdit.fields.length||item.contentEdit.fields.some(field=>!['route','note'].includes(field))))return null
    const route = item.route.trim(), stops = route.split(/\s+[–−—]\s+/)
    return { ...local, from: stops[0], to: stops.at(-1), route, source: item.source, sourceDocumentDate: item.sourceDocumentDate, reviewedAt: manual?'':item.verifiedAt || '', currentOperationConfirmed: false, fareVerifiedAt: undefined, scheduleVerifiedAt:undefined,...(manual?{contentEdit:item.contentEdit,note:typeof item.note==='string'?item.note:''}:{}) }
  }

  for (const item of remote) {
    if (!item || item.type !== 'bus') continue
    const byId = typeof item.id === 'string' && item.id ? bundledIndex.get(item.id) : undefined
    if (byId !== undefined) {
      const next = corrected(rows[byId], item)
      if (next) rows[byId] = next
      continue
    }
    if (item.targetNo !== undefined) {
      const matches = rows.map((row,index)=>row.no===item.targetNo?index:-1).filter(index=>index>=0)
      if (matches.length !== 1) continue
      const next = corrected(rows[matches[0]], item)
      if (next) rows[matches[0]] = next
    } else rows.push(item)
  }
  return rows
}
