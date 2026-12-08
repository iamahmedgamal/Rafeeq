// Date-specific "starting from" price for intercity bus and train rows.
// A row may carry: startFrom (EGP number), priceTravelDate (ISO yyyy-mm-dd), priceFetchedAt (ISO yyyy-mm-dd), priceClass (optional text).
// Without both dates the price is never shown, so it cannot look like a fixed fare.
const ISO = /^\d{4}-\d{2}-\d{2}$/
export const hasRoutePrice = r => r && r.startFrom != null
export function routePriceValid(r) {
  return hasRoutePrice(r) && Number.isFinite(Number(r.startFrom)) && Number(r.startFrom) > 0 && ISO.test(String(r.priceTravelDate || '')) && ISO.test(String(r.priceFetchedAt || ''))
}
const dmy = d => d.split('-').reverse().join('/')
export function routePriceLabel(r) {
  if (!routePriceValid(r)) return ''
  const cls = r.priceClass ? ` (${r.priceClass})` : ''
  return `أرخص سعر ظاهر: من ${Number(r.startFrom)} ج${cls} لرحلة يوم ${dmy(r.priceTravelDate)}، اتقرا يوم ${dmy(r.priceFetchedAt)}. مش سعر ثابت، بيتغير حسب اليوم والدرجة.`
}

// Item 46 (video): the transport price list had no way to look at prices as prices - a person had to read every row
// to find the cheapest. Ordering is the honest control here: a maximum-price filter would silently hide the rows
// whose price could not be read, and a missing price is not a cheap one.
// Rows without a readable price keep their place at the end in both price orders, and the list is never shortened.
export function orderPriceRows(rows, order = 'time') {
  const list = Array.isArray(rows) ? rows.slice() : []
  if (order !== 'cheap' && order !== 'dear') return list
  const dir = order === 'cheap' ? 1 : -1
  const price = r => (routePriceValid(r) ? Number(r.startFrom) : null)
  const priced = list.filter(r => price(r) != null)
  const rest = list.filter(r => price(r) == null)
  priced.sort((a, b) => (price(a) - price(b)) * dir)
  return [...priced, ...rest]
}
