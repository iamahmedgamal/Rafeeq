import { intercityFareSource, intercityReadDate } from './intercityFareRule.js'

// The microbus hubs are the app's price tables that were never really filled: 65 of the 77 bundled rows carry the same
// string, «حسب التعريفة», which names no number and no page. A dashboard row may replace the fare of the hub it names
// by id, and only when the fare carries a real number, a page and the day it was read on. Everything else leaves the
// bundled row exactly as it was, placeholder included: an unfilled row that looks filled is the defect this avoids.
const text = value => String(value ?? '').trim()

export const hubHasPricedFare = fare => /\d/.test(text(fare))

export function microbusFarePasses(row, { today } = {}) {
  if (!hubHasPricedFare(row?.fare)) return false
  return Boolean(intercityFareSource(row) && intercityReadDate(row, today))
}

export function microbusCloudRows(rows) {
  return (Array.isArray(rows) ? rows : []).filter(row => row && row.type === 'hub' && text(row.id) !== '')
}

export function mergeMicrobusHubs(hubs, cloudRows, { today } = {}) {
  const accepted = new Map()
  const rejected = []
  for (const row of microbusCloudRows(cloudRows)) {
    const id = text(row.id)
    if (!microbusFarePasses(row, { today })) { rejected.push(id); continue }
    accepted.set(id, row)
  }
  const merged = (Array.isArray(hubs) ? hubs : []).map(hub => {
    const cloud = accepted.get(text(hub?.id))
    if (!cloud) return hub
    const fareRead = { source: intercityFareSource(cloud), date: text(cloud.fareVerifiedAt) }
    const next = { ...hub, fare: text(cloud.fare), fareRead }
    const currency = text(cloud.currency)
    if (currency) next.currency = currency
    return next
  })
  // A row can pass the rule and still name an id this table does not have. The dashboard needs to see that apart from
  // a refused row: one is a wrong id, the other is a fare that cannot name its page.
  const ids = new Set((Array.isArray(hubs) ? hubs : []).map(hub => text(hub?.id)))
  const acceptedIds = [...accepted.keys()]
  return { hubs: merged, accepted: acceptedIds.filter(id => ids.has(id)), unmatched: acceptedIds.filter(id => !ids.has(id)), rejected }
}

// The number the dashboard shows beside this table: how many of its rows carry no priced source at all. A row holding
// «حسب التعريفة» is counted here, because a placeholder is not a price.
export function unfilledFareRows(hubs) {
  const rows = Array.isArray(hubs) ? hubs : []
  return { unfilled: rows.filter(hub => !hubHasPricedFare(hub?.fare)).length, total: rows.length }
}
