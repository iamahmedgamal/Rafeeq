import fs from 'fs'
const R = '/tmp/main-check'
const { EGYPT_PRODUCTS_SEED } = await import(R + '/src/data/productsSeed.js')
const { mergeProductSources } = await import(R + '/src/utils/productMerge.js')
const { findBrandReference, nonBrandToken } = await import(R + '/src/utils/brandPresentation.js')
const { canonicalBrandKey } = await import(R + '/src/data/brandAliases.js')
const readJson = (f) => { try { return JSON.parse(fs.readFileSync(R + '/src/data/' + f, 'utf8')) } catch { return [] } }
const merged = mergeProductSources(EGYPT_PRODUCTS_SEED, [...readJson('productsOffEgypt.json'), ...readJson('productsOffEgypt622.json'), ...readJson('productsOpenFoodFacts.json')])
const byBrand = new Map()
for (const row of merged) {
  const b = String(row.brand || '').trim(); if (!b) continue
  const k = canonicalBrandKey(b)
  if (!byBrand.has(k)) byBrand.set(k, { brand: b, n: 0, samples: [] })
  const e = byBrand.get(k); e.n++
  const nm = String(row.name || row.nameEn || '').trim()
  if (nm && e.samples.length < 3 && !e.samples.includes(nm)) e.samples.push(nm)
}
const c = JSON.parse(fs.readFileSync(R + '/docs/data/boycott-corpus-2026-12-06.json', 'utf8'))
const want = ['Raw Kettle Cooked potatoes', 'El Doha Selections', "Dara's", 'Elmtbkh', 'Halawani', 'Taanayel', 'Al Tahhan Golden Dates', 'هارفست فوودز', 'هارفست فوودز (ش.م.م)', 'Novogen Pharma', 'Wunder Chocolate', 'Tasty Bites', 'Italiano Plus', 'Jaguar Prime', 'The Good Habits BOOST', 'Chipsee', 'Mr. Brownie', 'Corona']
for (const name of want) {
  const e = byBrand.get(canonicalBrandKey(name))
  const hit = findBrandReference(name)
  console.log('==', name, '| records', e ? e.n : '?', '| products:', e ? e.samples.join(' / ').slice(0, 90) : '?')
  console.log('   resolves to:', hit ? hit.brand + ' | ' + hit.tier : 'MISSING')
}
console.log('--- target rows:')
for (const id of ['BX540-1471', 'BX92-001', 'BX541-106', 'BX541-053', 'BX52-004', 'BX541-093', 'BX541-179', 'BX284-003', 'BX541-207', 'BX541-104', 'BX541-236', 'BX285-001', 'BX52-002', 'BX541-028', 'BX511-008', 'BX443-002']) {
  const r = c.rows.find((x) => x.id === id)
  console.log(id, '|', r.name, '|', r.bo, '|', r.owner)
}
