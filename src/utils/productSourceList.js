// The product and brand sources, as rows the sources page prints. Loaded on demand: the sets are large and the page
// only needs them when the group is opened. A row keeps its own page and its own reading day; a row with none says so.
const iso = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ''))
const https = v => (/^https:\/\//.test(String(v || '')) ? String(v) : '')

// `loadOff` loads productsOpenFoodFacts.json; the page passes the bundler's import, a test passes a file read.
export async function loadProductSourceRows(loadOff) {
  const [{ EGYPT_PRODUCTS_SEED }, ref, ident, off] = await Promise.all([
    import('../data/productsSeed.js'),
    import('../data/boycottBrandReference.js'),
    import('../data/companyIdentityReference.js'),
    loadOff()
  ])
  const products = (EGYPT_PRODUCTS_SEED || []).map((p, i) => ({
    id: 'p' + i,
    name: String(p.name || p.nameEn || ''),
    url: https(p.source),
    read: iso(p.verifiedAt) ? String(p.verifiedAt) : '',
    // `verdict` is the page behind the product's verdict: the page differs from product to product, so each product keeps
    // its own and the name links to it. `extras` is the ownership page. Neither carries a day of its own: the row's day
    // is the record's, and nothing is added to them.
    verdict: https(p.campaignSource),
    extras: [
      https(p.ownershipSource) ? { kind: 'ownership', url: https(p.ownershipSource), read: '' } : null
    ].filter(Boolean)
  }))
  const brandList = [...(ref.BOYCOTT_BRAND_REFERENCE || []), ...(ident.IDENTITY_BRAND_REFERENCE || [])]
  const brands = brandList.map((b, i) => ({
    id: 'b' + i,
    name: String(b.brand || ''),
    url: https(b.source),
    read: iso(b.checkedAt) ? String(b.checkedAt) : '',
    extras: b.relationship && https(b.relationship.source) ? [{ kind: 'ownership', url: https(b.relationship.source), read: iso(b.relationship.checkedAt) ? String(b.relationship.checkedAt) : '' }] : []
  }))
  const offRows = Array.isArray(off) ? off : (Array.isArray(off && off.default) ? off.default : [])
  const days = [...new Set(offRows.map(r => r.verifiedAt).filter(iso))].sort()
  const offSummary = {
    count: offRows.length,
    withPage: offRows.filter(r => https(r.source)).length,
    read: days.length ? days[days.length - 1] : '',
    earlier: days.slice(0, -1)
  }
  return { products, brands, offSummary }
}
