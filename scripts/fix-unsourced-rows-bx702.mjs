import fs from 'fs'
const P = '/tmp/main-check/docs/data/boycott-corpus-2026-12-06.json'
const c = JSON.parse(fs.readFileSync(P, 'utf8'))
const byId = new Map(c.rows.map((r) => [r.id, r]))
const day = '2026-12-17'

// 1) Flake: a real source pair — the product page proves the brand is Cadbury, the parent's own brand
// page proves Cadbury is Mondelez, the US company whose nationality is the basis of this tier.
const flake = byId.get('MIG462-028')
flake.sources = [
  'https://www.cadbury.co.uk/products/brands/flake/',
  'https://www.mondelezinternational.com/our-brands/cadbury/',
]
flake.note = (flake.note || '') + ` Source restored ${day} (BX702): the Cadbury Flake product page names the product, and Mondelez International's own Cadbury brand page names the owner; the US nationality that carries this tier is the one already established for Mondelez rows (BX154-001, BX165-002). Neither page is the page removed in BX-CITE-01.`

// 2) Milky Way: Mars's own brand index carries the brand, the same source its sibling rows use.
const milky = byId.get('MIG462-057')
milky.sources = ['https://www.mars.com/our-brands']
milky.note = (milky.note || '') + ` Source restored ${day} (BX702): Mars Incorporated's own brand index lists Milky Way, the same page the corpus already relies on for M&M's (BX199-004) and Orbit (BX172-002). The page removed in BX-CITE-01 was a different product's page and is not reused.`

// 3) Veet Pure: a duplicate of the Veet row the corpus already answers, with its sources.
const veet = byId.get('MIG462-093')
veet.action = 'retire'
veet.superseded_by = 'BX74-001'
veet.note = `RETIRED, duplicate: BX74-001 answers Veet with a source (Reckitt Benckiser (Near East) Ltd, Israeli subsidiary, plus the brand's own product pages), and BX258-009/BX258-010 carry the product lines. Both rows say yes. Two rows for one brand make the answer depend on load order. ${veet.note || ''}`

// 4) Wilkinson: a duplicate of the Wilkinson Sword row sourced to Edgewell's SEC filing.
const wilk = byId.get('MIG462-099')
wilk.action = 'retire'
wilk.superseded_by = 'BX79-002'
wilk.note = `RETIRED, duplicate: BX79-002 answers Wilkinson Sword with Edgewell Personal Care's own SEC 10-K, and Edgewell's brand page lists Wilkinson Sword. Both rows say yes. ${wilk.note || ''}`

// 5) Puritan's Pride is left untouched: its owner field names Nestlé Health Science, and Nestlé is Swiss,
// which does not support the US-parent basis this row carries. That is a verdict question, not a citation.
fs.writeFileSync(P, JSON.stringify(c, null, 1))
console.log('flake sources:', flake.sources.length, '| milky sources:', milky.sources.length, '| retired:', veet.id, wilk.id)
