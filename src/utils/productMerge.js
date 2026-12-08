// Two sources feed the product directory: the curated seed (Arabic name, brand, verdict) and
// the Open Food Facts catalogue. Identity is the barcode, never the row id: an id collision
// between the sources once dropped 93 shopper-visible barcodes from the directory. So a shared
// gtin is one product - the seed row wins for every field it already carries, and only its
// empty fields are filled from the catalogue - and different gtins are different products, with
// the catalogue's ids namespaced so they can never collide with a seed id.
export function mergeProductSources(seedRows = [], catalogRows = []) {
  const byGtin = new Map()
  const out = []
  for (const row of seedRows) {
    const copy = { ...row }
    out.push(copy)
    if (copy.gtin) byGtin.set(String(copy.gtin), copy)
  }
  for (const row of catalogRows) {
    const gtin = row.gtin ? String(row.gtin) : ''
    const existing = gtin ? byGtin.get(gtin) : null
    if (existing) {
      for (const [key, value] of Object.entries(row)) {
        if (key === 'id' || key === 'gtin') continue
        if (existing[key] === undefined || existing[key] === null || existing[key] === '') existing[key] = value
      }
      continue
    }
    const copy = { ...row, id: 'off:' + row.id }
    out.push(copy)
    if (gtin) byGtin.set(gtin, copy)
  }
  return out
}
