import fs from 'fs'
const P = '/tmp/main-check/docs/data/boycott-corpus-2026-12-06.json'
const c = JSON.parse(fs.readFileSync(P, 'utf8'))
const byId = new Map(c.rows.map((r) => [r.id, r]))
// 36 of the 40: the product under the token is what the row's company makes. The four that are not are
// held below — two of them would have been wrong (thyme against an ice-cream brand, popcorn against a
// fashion house), which is why the product, not the name, decides.
const alias = {
  'Corona': 'BX154-002', 'Corona Milk chocolate': 'BX154-002',
  'The Good Habits BOOST': 'BX541-028', 'هارفست فوودز': 'BX284-003',
  'Challenger': 'BX601-122', "Dara's": 'BX541-106', 'Elmtbkh': 'BX541-053',
  'Italiano Plus': 'BX285-001', 'Jaguar Prime': 'BX52-002', 'Novogen Pharma': 'BX541-207',
  'Wunder Chocolate': 'BX541-104', 'Raw Kettle Cooked potatoes': 'BX540-1471',
  'Al Tahhan Golden Dates': 'BX541-179', 'Healthy Spread Kids': 'BX701-010',
  'Eva skin Clinic': 'BX701-013', 'LAS VEGAB': 'BX702-011',
  'Delomore': 'BX541-047', 'Delimere': 'BX541-047', 'Fargello': 'BX160-001', 'Fragello': 'BX160-001',
  'Mcvitirs': 'BX83-001', 'حداءق كاليفورنيا': 'BX301-003', 'نوفارتس': 'BX161-004',
  'Indome': 'BX86-002', 'Dolohin': 'BX313-006', 'Juhaina': 'BX289-002', 'اليحارة': 'BX601-083',
  'كادبري': 'BX77-002', 'Chepsy': 'BX143-001', 'Nesle': 'MIG462-065',
  "DINA'S FARM": 'BX285-004', 'Good Francs': 'BX342-001', 'Good Franco': 'BX342-001',
  'Krispers by Flamingo': 'BX506-005', 'HlmalaYa': 'BX59-002', 'Shanawany': 'BX601-054',
}
let added = 0
for (const [token, id] of Object.entries(alias)) {
  const row = byId.get(id)
  row.aliases = row.aliases || []
  if (!row.aliases.includes(token)) { row.aliases.push(token); added++ }
}
const notRuled = [
  ['Taanayel (dairy)', 'The token is the Lebanese Taanayel Les Fermes name, but the only product under it carries no readable name («ca»), so nothing shows the pack is theirs. Held until a pack is read.', []],
  ['matera (snack)', 'The name is one letter from the Israeli Materna baby formula, but the product under the token is «tektak», which is not formula. Held until a pack names the producer.', []],
  ["weal's (zaatar)", 'The spelling is close to Wall\'s ice cream, but the product is a zaatar pack — a different maker entirely. Held until a pack names the producer.', []],
  ['افندي (popcorn)', 'The spelling matches the Fendi fashion house, but the product is popcorn. Held until a pack names the producer.', []],
  ['El Doha Selections', 'The name suggests Al Doha\'s selection line, but the only product under the token is oat flakes, which Al Doha (rice, pasta, pulses) does not clearly make. Held until a pack names the producer.', []],
  ['Halawani (snacks)', 'The product is a crunchy spicy strip, and Halwani Bros (halawa, tahini, jam) does not clearly make it. Held until a pack names the producer.', []],
  ['هارفست فوودز (ش.م.م)', 'The token folds to Harvest Foods, but its only product is «البوادي», another brand. Held until a pack settles which company made it.', []],
  ['Tasty Bites (mixed vegetables)', 'Frozen mixed vegetables under a name close to the corpus row «Tasty», whose owner imports a different product range. Held until the pack names the producer.', []],
  ['Chipsee (salt chips)', 'A chips brand whose name is close to Chipseco but no record ties the two. Held until the pack or a company record names the producer.', []],
  ['Vita Celeiro', 'A Portuguese-sounding name close to Celeiro; no record ties the token to that company. Held until the pack names the producer.', []],
  ['Madina (dates)', 'The token carries Ajwa date packs and the date trade is full of shops selling under the city name; the closest corpus row is ELMADINA, a different company. Held until a pack names the producer.', []],
  ['Milano (biscuits)', 'The closest row is Deborah Milano, a cosmetics company, which cannot be the maker of a biscuit. Held until the pack names the producer.', []],
  ['Delicia Masreya', 'Close to the corpus row «Masreya» but not the same name, and the product does not settle it. Held until a pack names the producer.', []],
  ['New Time Brunch', 'Close to the corpus row «Brunch» but the name carries a second word that may be a different company. Held until a pack names the producer.', []],
  ['Roarz Jaguar', 'Carries «Jaguar», which the corpus answers as Egypt Foods Group snacks, but the leading word may name another company. Held until a pack settles it.', []],
  ['Yumminess', 'Close to «Yummies» but not the same name. Held until a pack names the producer.', []],
  ['Cler', 'Close to «Clear» but two letters short and the product does not settle it. Held until a pack names the producer.', []],
  ['هيلثي', 'The word means «healthy» and sits next to a corpus row for «هيلتي», a different brand. Held until a pack names the producer.', []],
  ['كيتكو', 'Close to «كيكو» but not the same name. Held until a pack names the producer.', []],
  ['مارينا', 'Close to «ميرينا» but not the same name. Held until a pack names the producer.', []],
  ['الصقر للصناعات الغذائيو', 'The leading word (falcon) differs from the corpus row «الضحى للصناعات الغذائية» (duha); the rest of the name is the generic «for food industries». Held until a pack names the company.', []],
  ['Foodigo', 'Close to «Foodico» but not the same name. Held until a pack names the producer.', []],
]
let nr = 0
const have = new Set(c.not_ruled.map((e) => e.name))
for (const [name, reason, evidence] of notRuled) {
  if (have.has(name)) continue
  const entry = { name, reason, kind: 'verdict-gap' }
  if (evidence.length) entry.evidence = evidence
  c.not_ruled.push(entry)
  nr++
}
fs.writeFileSync(P, JSON.stringify(c, null, 1))
console.log('aliases added:', added, '| not_ruled added:', nr)
