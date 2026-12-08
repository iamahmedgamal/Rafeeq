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
