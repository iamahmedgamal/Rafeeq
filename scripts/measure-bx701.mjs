import fs from 'fs'
const R = '/tmp/snap'
const { EGYPT_PRODUCTS_SEED } = await import(R + '/src/data/productsSeed.js')
const { mergeProductSources } = await import(R + '/src/utils/productMerge.js')
const { findBrandReference } = await import(R + '/src/utils/brandPresentation.js')
const { canonicalBrandKey } = await import(R + '/src/data/brandAliases.js')
const j = (f) => { try { return JSON.parse(fs.readFileSync(R + '/src/data/' + f, 'utf8')) } catch { return [] } }
const merged = mergeProductSources(EGYPT_PRODUCTS_SEED, [...j('productsOffEgypt.json'), ...j('productsOffEgypt622.json'), ...j('productsOpenFoodFacts.json')])
const cls = {}
for (const r of merged) cls[r.classification || 'none'] = (cls[r.classification || 'none'] || 0) + 1
const byBrand = new Map()
for (const r of merged) {
  const b = (r.brand || '').trim(); if (!b) continue
  const k = canonicalBrandKey(b)
  if (!byBrand.has(k)) byBrand.set(k, { brand: b, n: 0, samples: [] })
  const e = byBrand.get(k); e.n++
  const nm = String(r.name || r.nameEn || '').trim()
  if (nm && e.samples.length < 2 && !e.samples.includes(nm)) e.samples.push(nm)
}
const miss = [...byBrand.values()].filter((e) => !findBrandReference(e.brand))
console.log('merged', merged.length, JSON.stringify(cls))
console.log('brand tokens', byBrand.size, 'unresolved', miss.length, 'records', miss.reduce((a, e) => a + e.n, 0))
for (const t of ['Corona Chocolate', 'مزارع دينا', 'Ehrmann', 'Gusto', 'KICK.', 'هنترز', 'Abo auf', 'ReallyGood']) {
  const r = findBrandReference(t)
  console.log(t, '->', r ? (r.brand || r.display || 'row') : 'MISSING')
}
miss.sort((a, b) => b.n - a.n)
console.log('top unresolved:', miss.slice(0, 12).map((e) => e.brand + '(' + e.n + ')').join(', '))
fs.writeFileSync('/tmp/current_master2.json', JSON.stringify(miss.map((e) => ({ brand: e.brand, n: e.n, samples: e.samples })), null, 1))
