import fs from 'node:fs'

const corpusPath = '/tmp/raf/docs/data/boycott-corpus-2026-12-06.json'
const corpus = JSON.parse(fs.readFileSync(corpusPath, 'utf8'))
const byId = new Map(corpus.rows.map((r) => [r.id, r]))

// ---- 1. aliases: a catalogue token that is the same brand, spelled differently ----
const aliasAdds = [
  ['BX75-006', ['Freskal', 'فرسكا'], 'Catalogue token «Freskal» with packs reading فريسكا/فرسكا and 6223000 barcodes: Edita\'s Freska wafers. Alias added 20 Dec 2026 (BX740-COVERAGE).'],
  ['BX75-003', ['Hoho', 'HOHOs'], 'Catalogue token «Hoho» with packs reading HOHOS/هوهوز: Edita\'s HoHos. Alias added 20 Dec 2026 (BX740-COVERAGE).'],
  ['BX421-001', ['Bahayer'], 'Catalogue token «Bahayer» with packs reading Bashayer/بشاير: Sakr Group\'s Bashayer juice. Alias added 20 Dec 2026 (BX740-COVERAGE).'],
  ['BX541-172', ['Monginis', 'Ginis', 'مونجيني'], 'Catalogue token «Ginis» with packs reading مونجيني كيك: Monginis Egypt cakes. Alias added 20 Dec 2026 (BX740-COVERAGE).'],
  ['BX541-100', ['Taw Taw', 'Tan Tan', 'تاو تاو'], 'Catalogue token «Tan Tan» with packs reading Taw Taw/تاو تاو: Happy Sweet Company\'s Taw Taw cakes. Alias added 20 Dec 2026 (BX740-COVERAGE).'],
  ['BX541-018', ['Tik Tak', 'TikTak', 'تيك تاك'], 'Catalogue token «Tik Tak» with packs reading تيك تاك / Tiktik koshary: GK Food Industries\' Tik tik. Alias added 20 Dec 2026 (BX740-COVERAGE).'],
  ['BX260-005', ['Galaxy Jewels', 'Jewels', 'جواهر'], 'Catalogue token «Jewels»: three of its five packs print «Galaxy jewels» / «Galaxy JEWELS», and Galaxy Jewels is a Mars Galaxy product (galaxychocolate.com). Alias added 20 Dec 2026 (BX740-COVERAGE). The bare word is the weakest of the three and is recorded here as a resolution aid, not as a sourced spelling.'],
]
for (const [id, adds, note] of aliasAdds) {
  const row = byId.get(id)
  if (!row) throw new Error('missing row ' + id)
  row.aliases = [...(row.aliases || [])]
  for (const a of adds) if (!row.aliases.some((x) => String(x).toLowerCase() === a.toLowerCase())) row.aliases.push(a)
  row.note = (row.note ? row.note + ' ' : '') + note
}

// ---- 2. new rows: a brand with a published page that names it ----
const newRows = [
  {
    id: 'BX740-001',
    name: 'Paradise (juice, Egypt)',
    aliases: ['Paradise', 'بارادايس'],
    bo: 'no',
    action: 'add',
    owner: "EGYTCO (Egypt) — «Paradise» is the export name of EGYTCO's Everyday fruit juice",
    sources: ['https://www.paradiseeveryday.com/about.html'],
    price_source: null,
    tier: 'egypt-local-verified',
    tier_basis: "NO. The brand's own About page says EGYTCO is an Egyptian trade and distribution company established in 1973, that it created the brand Everyday, and that Everyday's fruit juice is called «Paradise» and is exported to more than 50 countries. Egyptian ownership is not boycotted under the criteria, and no Israeli entity and no boycotted-company stake was found in this check. Caveat recorded with the row: three of the catalogue's Paradise records are ice-cream packs, which may be a different Paradise; the row is read from the juice records.",
    checkedAt: '2026-12-20',
    note: 'Catalogue token «Paradise» had no row, so twelve packs showed no badge. The juice packs are EGYTCO/Everyday\'s Paradise; the ice-cream packs under the same token are not proven to be the same brand.',
    tierSource: 'catalogue coverage pass 20 Dec 2026 (BX740)',
    sourceGrade: 'company-source',
    sourceGradeBasis: 'The company\'s own page names the brand and the company; confidence high for the juice records',
  },
  {
    id: 'BX740-002',
    name: "Blendy (fruit juices, Egypt)",
    aliases: ['Blendy', 'بليندي', 'بليندى'],
    bo: 'no',
    action: 'add',
    owner: "Mom's Food (Egypt) — Blendy is one of its product lines",
    sources: ['https://moms-food.com/product-lines/blendy-fruit-juices/', 'https://www.bwe21.com/team/riham-el-aasar/'],
    price_source: null,
    tier: 'egypt-local-verified',
    tier_basis: "NO. Mom's Food's own product-line page carries «Blendy – Fruit Juices» as one of its lines, and the owner and GM of Mom's Food is listed on the Businesswomen of Egypt 21 register with a moms-food.com address. Egyptian ownership is not boycotted under the criteria, and no Israeli entity and no boycotted-company stake was found in this check.",
    checkedAt: '2026-12-20',
    note: 'Catalogue token «Blendy» had no row, so seven packs showed no badge.',
    tierSource: 'catalogue coverage pass 20 Dec 2026 (BX740)',
    sourceGrade: 'company-source',
    sourceGradeBasis: "The manufacturer's own site names the brand; confidence high",
  },
  {
    id: 'BX740-003',
    name: 'Adio (soda, Egypt)',
    aliases: ['Adio', 'أديو', 'Oasis'],
    bo: 'no',
    action: 'add',
    owner: 'Coolest Bottle Egypt (Egypt) — owns the adio and Oasis trademarks',
    sources: ['https://www.tagedha.com/show_company/kolyst-botl', 'https://adiofizz.com/'],
    price_source: null,
    tier: 'egypt-local-verified',
    tier_basis: 'NO. The company register page for كوليست بوتل (Coolest Bottle) states it is a 100% Egyptian company producing soft drinks, that it owns the adio and Oasis trademarks, and that its Sadat City plant started production in 2019. Adio\'s own site carries the brand. Egyptian ownership is not boycotted under the criteria, and no Israeli entity and no boycotted-company stake was found in this check.',
    checkedAt: '2026-12-20',
    note: 'Catalogue token «Adio» had no row, so five packs (three of them Oasis, same owner) showed no badge. A December 2026 Cairo24 interview with the owner is additional context, not the source of the verdict.',
    tierSource: 'catalogue coverage pass 20 Dec 2026 (BX740)',
    sourceGrade: 'company-register',
    sourceGradeBasis: 'A company register entry plus the brand\'s own site; confidence high',
  },
  {
    id: 'BX740-004',
    name: 'SLVRSKN (coffee, Egypt)',
    aliases: ['SLVR SKN', 'SLVRSKN', 'slvrskn'],
    bo: 'no',
    action: 'add',
    owner: 'SLVRSKN Coffee Roasters (Egypt, Cairo)',
    sources: ['https://slvrskn.com/pages/about-us'],
    price_source: null,
    tier: 'egypt-local-verified',
    tier_basis: "NO. The brand's own site carries its About page and sells in EGP with Egyptian delivery, and the Cairo product-photography credit places the brand in Egypt. Egyptian ownership is not boycotted under the criteria, and no Israeli entity and no boycotted-company stake was found in this check.",
    checkedAt: '2026-12-20',
    note: 'Catalogue token «SLVR SKN» had no row, so five packs showed no badge.',
    tierSource: 'catalogue coverage pass 20 Dec 2026 (BX740)',
    sourceGrade: 'company-source',
    sourceGradeBasis: "The brand's own site; confidence high",
  },
  {
    id: 'BX740-005',
    name: 'Al Ameed (coffee, Jordan)',
    aliases: ['Al Ameed', 'العميد'],
    bo: 'no',
    action: 'add',
    owner: 'Al Ameed Coffee (Jordan, family-run, roasting since 1973)',
    sources: ['https://www.alameedcoffee.com/en/story'],
    price_source: null,
    tier: 'not-boycotted-verified',
    tier_basis: "NO. The company's own story page says it began as a coffee-roasting shop in 1973 and describes itself as one of Jordan's most trusted coffee brands: Jordanian ownership is not boycotted under the criteria, and no Israeli entity and no boycotted-company stake was found in this check.",
    checkedAt: '2026-12-20',
    note: 'Catalogue token «Al Ameed» had no row, so four packs showed no badge. Two of the four packs are Abdel Maaboud products (Egyptian coffee) under the same token, so the brand field on those rows is mixed and should be corrected at the catalogue.',
    tierSource: 'catalogue coverage pass 20 Dec 2026 (BX740)',
    sourceGrade: 'company-source',
    sourceGradeBasis: "The company's own page names the company and the country; confidence high",
  },
  {
    id: 'BX740-006',
    name: 'Easy Mouzuo (nectar, Egypt)',
    aliases: ['Easy Mouzou', 'Easy Mouzuo', 'ايزي موزو'],
    bo: 'no',
    action: 'add',
    owner: 'Faragalla (Egyptian Food Industries, Egypt) — Easy Mouzuo is a Faragalla juice line',
    sources: ['https://thetasteofegypt.com/products/easy-mouzuo-by-faragalla', 'https://faragalla.com/'],
    price_source: null,
    tier: 'egypt-local-verified',
    tier_basis: "NO. A published distributor page sells the pack as «Easy Mouzuo apple by Faragalla», and Faragalla's own site is the Egyptian food group whose ranges include juice. Egyptian ownership is not boycotted under the criteria, and no Israeli entity and no boycotted-company stake was found in this check. The link between brand and company rests on the distributor page: Faragalla's own site does not name the brand.",
    checkedAt: '2026-12-20',
    note: 'Catalogue token «Easy Mouzou» had no row, so seven packs showed no badge.',
    tierSource: 'catalogue coverage pass 20 Dec 2026 (BX740)',
    sourceGrade: 'distributor-page',
    sourceGradeBasis: 'A published distributor page names the product and the company; Faragalla\'s own site does not name the brand, so confidence is medium-high',
  },
]
for (const row of newRows) {
  if (byId.has(row.id)) throw new Error('id already used ' + row.id)
  corpus.rows.push(row)
}

fs.writeFileSync(corpusPath, JSON.stringify(corpus, null, 1))
console.log('rows now', corpus.rows.length, 'aliases added', aliasAdds.length, 'new rows', newRows.length)
