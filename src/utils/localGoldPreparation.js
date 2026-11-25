// Free informational dealer quotes. No advice, rankings or world-price substitution.
export const LOCAL_GOLD_DATA_ENABLED = true
export const LOCAL_GOLD_SOURCE = 'https://getdaleelak.com/ar/api'
const instruments = { 'gold-24k': 'EGP/g', 'gold-21k': 'EGP/g', 'gold-18k': 'EGP/g', 'gold-pound': 'EGP' }
const positive = n => typeof n === 'number' && Number.isFinite(n) && n > 0
const validTime = (value, now) => typeof value === 'string' && Number.isFinite(Date.parse(value)) && Date.parse(value) > 0 && Date.parse(value) <= now + 300000 && now - Date.parse(value) <= 86400000
export function prepareLocalGold(payload, now = Date.now()) {
  if (payload?.schemaVersion !== 1 || !validTime(payload.generatedAt, now) || !Array.isArray(payload.assets)) return null
  const rows = []
  for (const asset of payload.assets) {
    if (!Object.hasOwn(instruments, asset?.slug) || asset.category !== 'metals' || asset.kind !== 'metal' || asset.market !== 'competitive' || asset.unit !== instruments[asset.slug] || !validTime(asset.observedAt, now) || asset.freshness?.stale !== false || asset.freshness?.state !== 'fresh' || !Array.isArray(asset.sellers)) continue
    const sellers = asset.sellers.filter(s => typeof s?.seller === 'string' && s.seller.trim() && s.seller.length <= 120 && positive(s.buy) && positive(s.sell) && s.buy <= s.sell).slice(0, 30).map(s => ({ name: s.seller, nameAr: typeof s.sellerAr === 'string' && s.sellerAr.length <= 120 ? s.sellerAr : '', buy: s.buy, sell: s.sell }))
    if (sellers.length && !rows.some(row => row.slug === asset.slug)) rows.push({ slug: asset.slug, unit: asset.unit, observedAt: asset.observedAt, sellers })
  }
  return rows.length ? { generatedAt: payload.generatedAt, sourceUrl: LOCAL_GOLD_SOURCE, rows } : null
}

export function validLocalGold(snapshot, now = Date.now()) {
  if (snapshot?.sourceUrl !== LOCAL_GOLD_SOURCE || !Array.isArray(snapshot.rows)) return false
  const checked = prepareLocalGold({schemaVersion:1, generatedAt:snapshot.generatedAt, assets:snapshot.rows.map(row => ({slug:row.slug, category:'metals', kind:'metal', market:'competitive', unit:row.unit, observedAt:row.observedAt, freshness:{state:'fresh',stale:false}, sellers:Array.isArray(row.sellers)?row.sellers.map(s => ({seller:s.name,sellerAr:s.nameAr,buy:s.buy,sell:s.sell})):[]}))}, now)
  return checked !== null && checked.rows.length === snapshot.rows.length && checked.rows.every((row,i) => row.slug===snapshot.rows[i].slug && row.unit===snapshot.rows[i].unit && row.observedAt===snapshot.rows[i].observedAt && row.sellers.length===snapshot.rows[i].sellers.length && row.sellers.every((seller,j) => ['name','nameAr','buy','sell'].every(key=>seller[key]===snapshot.rows[i].sellers[j][key])))
}
