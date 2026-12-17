import fs from 'fs'
const P = '/tmp/main-check/docs/data/boycott-corpus-2026-12-06.json'
const c = JSON.parse(fs.readFileSync(P, 'utf8'))
const kept = c.rows.find((r) => r.id === 'BX541-179')
kept.aliases = kept.aliases || []
if (!kept.aliases.includes('Golden Dates')) kept.aliases.push('Golden Dates')
kept.note = (kept.note || '') + ' 2026-12-17 (BX708): the catalogue carries the brand as «Golden Dates»; the company trades as Al Tahhan Golden Dates (LinkedIn), so the short form is an alias here. Verdict and sources unchanged.'
const held = [
  ['K Eats (salad)', 'The product is a restaurant-style chicken salad and the only page found is an Egyptian restaurant that sells one; no packaged brand or producer is named. Held until a pack or a company record names the producer.', []],
  ['Od gourmet (iced coffee)', 'The product is sold by Gourmet Egypt, which may be the seller rather than the maker, and no record names the producer of O.D.Gourmet. Held until a pack names it.', ['https://gourmetegypt.com/o-d-gourmet-original-ice-coffee']],
  ['Flona (spread cheese)', 'Egyptian barcode 6223005051615 and a product record, but no company page, registry entry or press names the producer. Held until one does.', ['https://food.gudq.com/p/6223005051615.html']],
  ['Baladi (baladi bread)', 'The pages found sell Egyptian baladi bread abroad (Bakely), and no record ties the catalogue token to a named producer. Held until a pack names one.', ['https://www.bakely.eu/']],
  ['Fresh Freeze (frozen garlic)', 'The brand site sells the frozen minced garlic in the catalogue but names no country or legal company on the page read. Held until a company record names the owner.', ['https://www.freshfreeze.co/products/frozenmincedgarlic']],
  ['Marsa (mackerel)', 'Only a product-database record with a non-Egyptian barcode; no producer named. Held until a pack names one.', ['https://myproduct.guru/p/0769503575353']],
  ['Wafee (kitchenware)', 'A LinkedIn company page and a product record, no country, no legal name, and the product is a mandolin rather than a food. Held until a company record names the owner.', []],
  ['Harvestina King (bajela)', 'The listings found sell Harvestina bajela in Australia with a shop name as the brand field; no producer named. Held until a pack names one.', ['https://alldayshopping.com.au/products/harvestina-bajela-380g']],
]
const have = new Set(c.not_ruled.map((e) => e.name))
let added = 0
for (const [name, reason, evidence] of held) {
  if (have.has(name)) continue
  const entry = { name, reason, kind: 'verdict-gap' }
  if (evidence.length) entry.evidence = evidence
  c.not_ruled.push(entry)
  added++
}
fs.writeFileSync(P, JSON.stringify(c, null, 1))
console.log('alias added: Golden Dates -> BX541-179 | not_ruled added:', added)
