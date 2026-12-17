import fs from 'fs'
const P = '/tmp/snap/docs/data/boycott-corpus-2026-12-06.json'
const c = JSON.parse(fs.readFileSync(P, 'utf8'))
const add = [
  ['Fit (Fit Bar protein bar)', 'The catalogue token «Fit» is a whey protein bar sold on Amazon.eg, and nothing else names the company behind it: no brand site, no Egyptian registry record and no press. Held until a pack read or a company record names the producer.', []],
  ['TVN (تي ڤي إن)', 'Egyptian sports-supplement brand: its barcode prefix 6224011 is Egyptian, Egyptian stores sell it and an Egyptian press piece covers a TVN event, but no company page, registry record or filing names the owner. Held until the owner is named.', ['https://beseha.com/ar/product/%d8%aa%d9%8a-%d9%81%d9%8a-%d8%a7%d9%86-%d8%a8%d8%b1%d9%88%d8%aa%d9%8a%d9%86-%d8%a8%d8%a7%d8%b1']],
  ['Naturesta (sauces)', 'Brand site and LinkedIn page describe seed-to-bottle sauces but name no country, no legal company and no owner. Held until a company record names one.', ['https://naturesta.com/']],
  ['GRO (plant milk)', 'Retail listings say GRO almond and oat milk is produced in Egypt, but neither the brand nor a producer is named anywhere in the record. Held until the producer is named.', ['https://minutes.noon.com/egypt-en/now-product/ZB502DB503D51258A7E63Z-1']],
  ['Madina (Ajwa dates)', 'The token carries Ajwa date packs; the date trade is full of shops selling under the city name, and no producer or owner is named in the record. Held until a pack or a company record names one.', []],
  ['Blox (biscuits, Egypt)', 'Blox tea biscuits and wafers are sold in Egypt, but no manufacturer record was found: the Egyptian biscuit makers checked do not name the brand. Held until a pack read or a manufacturer record names it.', ['https://fattuta.com/eg/brand/blox']],
  ['Alda (pasta)', 'The closest match found is Al Doha (aldohagroup.com), a different spelling, and no record ties «Alda» pasta to that company or to any other. Held until a pack or a company record names the producer.', ['https://aldohagroup.com/ar']],
  ['PANAMA (juices)', 'Chipma Food (Panama) sells a mango nectar and lists a Panama brand portfolio, but no record ties the Egyptian catalogue token «PANAMA» to that company. Held until the pack names the producer.', ['https://chipmafood.com/portfolio/nectar-de-mango/']],
  ['Nordic (frozen seafood)', 'Frozen salmon and shrimp sold in Egypt under «نورديك»; a Nordic Fish Trading L.L.C exists in Dubai but no record ties it to these packs. Held until the importer or producer is named.', []],
  ['Gourmet kitchen (jam)', 'Gourmet Egypt is a Cairo food business, but no record shows an own-label jam under «Gourmet kitchen». Held until a pack or the retailer names the producer.', ['https://gourmetegypt.com/company-overview']],
  ['Ahl Al Khair (Rumi cheese)', 'Egyptian barcode 6225000661226 and an Open Food Facts record naming the brand, but no company, registry or press record names the producer. Held until one does.', ['https://world.openfoodfacts.org/product/6225000661226/aged-rumi-cheese-ahl-al-khair']],
  ['Adams Garden (peanut butter)', 'A US Adams peanut butter exists, but no record ties this pack to J.M. Smucker or to any other owner, and the brand spelling differs. Held until the pack names the producer.', ['http://amart.com.eg/adams-peanut-butter-creamy-510-gm']],
  ['Advanced Nutrition (protein bar)', 'Sold by an Egyptian supplement retailer, but the brand names no company and no record names one. Held until the producer is named.', ['https://www.asnegypt.com/product/advanced-protein-bar-peanut-butter-12-bars']],
  ['Besty Food (halva)', 'A trade listing attributes the halawa to El Nems Food Stuff Co., which is not confirmed by any second record and names no country. Held until a company record confirms it.', ['https://www.tradekey.com/product-free/Plain-Halawa-658018.html']],
  ['Agro Foody (black beans)', 'The only page found is an Egyptian shop whose name does not match the token, and no producer is named. Held until a pack or a company record names one.', []],
  ['Al Tahhan (dates)', 'The brand site sells dates but names no company country or registration, and no second record names the owner. Held until a company record names one.', ['https://altahhandates.com/']],
  ['Al Arafa (maamoul dates)', 'A row for Haj Arafa (BX319-001) exists and sells the same product, but nothing ties the catalogue token «Al Arafa» to that company rather than to another Arafa business. Held until a pack read settles which one it is.', ['https://hajarafa.com/en/products/maamoul-dates-%D9%85%D8%B9%D9%85%D9%88%D9%84-%D8%AA%D9%85%D8%B1']],
]
const have = new Set(c.not_ruled.map((e) => e.name))
let added = 0
for (const [name, reason, evidence] of add) {
  if (have.has(name)) continue
  const entry = { name, reason, kind: 'verdict-gap' }
  if (evidence.length) entry.evidence = evidence
  c.not_ruled.push(entry)
  added++
}
const wrap = 'Wrap & Roll (tortillas)'
if (!have.has(wrap)) {
  c.not_ruled.push({
    name: wrap,
    reason: 'The brand belongs to Flour Masters, part of HMH Holding, whose own about page says the group keeps a corporate office in Delaware with subsidiaries in Mexico, the United Kingdom and the United Arab Emirates and factories in the UAE. Whether a Delaware corporate office makes the brand an American company under Ahmed\'s rule, or the UAE manufacturing decides it, is a question about the rule itself. Held for his answer, not guessed.',
    evidence: ['https://hmhholding.com/about/', 'https://www.flourmasters.com/our-brands'],
    kind: 'decision',
  })
  added++
}
fs.writeFileSync(P, JSON.stringify(c, null, 1))
console.log('not_ruled entries added:', added, '| total now:', c.not_ruled.length)
