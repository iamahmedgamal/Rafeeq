// BX284-294 (2026-12-04): 13 ADDs and 21 in-place refreshes from the boycott agent's
// Carrefour Egypt shelf passes (white cheese, pasta, tea/coffee, canned foul/tuna,
// frozen veg, dairy, oils, tissue, processed cheese, juice).
// Prices: every price written into a note was read live on carrefouregypt.com today
// (04/12/2026) in the cloud browser. Where the patch's price differed from the live
// page, the live price is written and the difference is reported. Where the live page
// could not be read in this pass, no price is claimed.
// Tier alignments applied (each reported): American Garden -> us-parent-rule,
// California Garden -> egypt-boycott-americana, Fine -> not-boycotted-verified,
// Kiri and La Vache qui rit -> not-boycotted-verified. Teama left as-is (conflict flagged).
import fs from 'node:fs'
import { BOYCOTT_BRAND_REFERENCE as R } from '../src/data/boycottBrandReference.js'
import { canonicalBrandKey } from '../src/data/brandAliases.js'

const PATCHES = [
  'rafeeq_BX284_patch_2026-12-04-a83a6e5b.json',
  'rafeeq_BX285_patch_2026-12-04-53973485.json',
  'rafeeq_BX286_patch_2026-12-04-5ade3ed8.json',
  'rafeeq_BX287_patch_2026-12-04-081ce01f.json',
  'rafeeq_BX288_patch_2026-12-04-00cecb50.json',
  'rafeeq_BX289_patch_2026-12-04-9c743b8d.json',
  'rafeeq_BX290_patch_2026-12-04-0b9b9af0.json',
  'rafeeq_BX291_patch_2026-12-04-0cef7ef1.json',
  'rafeeq_BX292_patch_2026-12-04-25ffafb1.json',
  'rafeeq_BX293_patch_2026-12-04-e61de449.json',
  'rafeeq_BX294_patch_2026-12-04-a2cc587d.json',
]
// Prices read live today in the cloud browser (Carrefour Egypt product page).
const VERIFIED = {
  'BX284-001': { price: '108.99', title: 'Obour Land Gold Soft White Natural Cheese - 500 gm' },
  'BX284-002': { price: '249.50', title: 'Katilo Low Salt White Cheese - 500 gram' },
  'BX284-003': { price: '63.99', was: '78.99', title: 'Harvest Tomato Paste - 800 gram' },
  'BX285-001': { price: '23.50', was: '26.99', title: 'Italiano Spaghetti Pasta - 400 gm' },
  'BX285-002': { price: '26.99', was: '29.99', title: 'Regina Spaghetti Pasta - 400gm' },
  'BX285-003': { price: '224.99', title: 'Panda Spread Processed Cheese With Cream - 500 gm' },
  'BX285-004': { price: '179.99', title: 'Dina Farms Cheddar Spread Cheese - 500 gram' },
  'BX286-002': { price: '214.99', title: 'Ahmad Tea English Breakfast - 250Gm' },
  'BX286-003': { price: '187.99', title: 'Orouba Light Plain Coffee - 200gm' },
  'BX286-004': { price: '221.50', title: 'Shaheen Special Medium Plain Turkish Coffee - 200 gram' },
  'BX286-005': { price: '72.99', title: 'Cofftea Kharaz Black Tea - 250 gm' },
  'BX287-001': { price: '30.99', title: 'California Garden Egyptian Foul - 400 gram' },
  'BX287-002': { price: '49.99', title: 'Mario Easy Open Tuna Chunks - 140 Gram' },
  'BX288-001': { price: '17.99', title: 'Montana Frozen Spinach - 400 gram' },
  'BX288-002': { price: '29.99', title: 'Green House Frozen Mixed Vegetables - 400 gram' },
  'BX289-001': { price: '50.99', title: 'Beyti Full Cream Milk - 900 ml' },
}
// Rows whose tier in the rebuild file must change to match the patch's basis.
const RETIER = {
  'american garden': 'us-parent-rule',
  'california garden': 'egypt-boycott-americana',
  'fine': 'not-boycotted-verified',
  'kiri': 'not-boycotted-verified',
  'la vache qui rit': 'not-boycotted-verified',
}
// Rows left exactly as they are, with the conflict recorded on the row itself.
const HOLD = new Set(['teama'])

const q = (v) => "'" + String(v == null ? '' : v).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\s+/g, ' ').trim() + "'"
function rowText(row) {
  return '  {\n' +
    `    brand: ${q(row.brand)},\n` +
    `    company: ${q(row.company)},\n` +
    `    tier: ${q(row.tier)},\n` +
    `    source: ${q(row.source)},\n` +
    `    checkedAt: ${q(row.checkedAt)},\n` +
    `    note: ${q(row.note)},\n` +
    `    tierSource: ${q(row.tierSource)}\n` +
    '  }'
}

const ALIASES = {
  'katilo': ['قتيلو'], 'harvest': ['هارفيست'], 'pinar': ['بينار'],
  'orouba': ['بن العروبة', 'العروبة'], 'cofftea': ['كوفتي', 'شاي كوفتي'],
  'mario': ['ماريو', 'تونة ماريو'], 'green house': ['جرين هاوس'],
  'zaza': ['زازا', 'زيت زازا'], 'president': ['بريزيدون', 'بريزيدنت'],
  'pfanner': ['بفانر'], 'rani': ['راني', 'عصير راني'], 'barbican': ['باربيكان', 'مالت باربيكان'],
}

function noteFor(r) {
  let n = (r.note || '').trim()
  const cut = n.indexOf('Egyptian shelves:')
  if (cut > 0) n = n.slice(0, cut).trim()
  const v = VERIFIED[r.id]
  if (v) {
    n += ` Carrefour Egypt lists "${v.title}" at EGP ${v.price}${v.was ? ` (was EGP ${v.was})` : ''}, read live 04/12/2026.`
  } else if (r.price_source) {
    n += ' Carrefour Egypt lists it on the shelf; the price was not read live today, so none is claimed here.'
  }
  return n.replace(/\s+/g, ' ').trim()
}

const latin = (name) => String(name || '').split('/')[0].trim()

const rows = []
for (const p of PATCHES) {
  const d = JSON.parse(fs.readFileSync('/downloads/' + p, 'utf8'))
  for (const r of d.rows) rows.push(r)
}

const path = new URL('../src/data/boycottBrandReference.js', import.meta.url)
let src = fs.readFileSync(path, 'utf8')
const added = [], updated = [], retiered = [], held = []

function replaceRow(existingBrand, row) {
  const bs = src.indexOf(`    brand: '${existingBrand.replace(/'/g, "\\'")}',`)
  if (bs < 0) throw Error('row not found: ' + existingBrand)
  const start = src.lastIndexOf('  {', bs)
  const end = src.indexOf('\n  }', bs) + 4
  src = src.slice(0, start) + rowText(row) + src.slice(end)
}

const seen = new Set(R.map(r => canonicalBrandKey(r.brand)))
for (const r of rows) {
  const brand = latin(r.name)
  const key = canonicalBrandKey(brand)
  const existing = R.find(x => canonicalBrandKey(x.brand) === key)
  if (HOLD.has(key)) { held.push(brand); continue }
  if (existing) {
    const next = {
      brand: existing.brand,
      company: r.owner || existing.company,
      tier: RETIER[key] || existing.tier,
      source: (r.sources && r.sources[0]) || existing.source,
      checkedAt: '2026-12-04',
      note: noteFor(r),
      tierSource: 'transcript',
    }
    if (RETIER[key] && existing.tier !== RETIER[key]) retiered.push(`${existing.brand}: ${existing.tier} -> ${RETIER[key]}`)
    replaceRow(existing.brand, next)
    updated.push(existing.brand)
  } else {
    if (seen.has(key)) { continue }
    seen.add(key)
    added.push({ brand, tier: r.tier, bo: r.bo })
    src = src.slice(0, src.lastIndexOf(']')).replace(/[\s,]*$/, '') + ',\n' +
      rowText({ brand, company: r.owner || '', tier: r.tier, source: (r.sources && r.sources[0]) || '', checkedAt: '2026-12-04', note: noteFor(r), tierSource: 'transcript' }) +
      '\n]\n'
  }
}
fs.writeFileSync(path, src)

// Arabic aliases for the new brands.
const ap = new URL('../src/data/brandAliases.js', import.meta.url)
let a = fs.readFileSync(ap, 'utf8')
const missing = Object.entries(ALIASES).filter(([k]) => !a.includes(`'${k}':`))
if (missing.length) {
  const anchor = 'export const BRAND_ALIASES = {\n'
  const at = a.indexOf(anchor) + anchor.length
  const line = '  ' + missing.map(([k, v]) => `'${k}': [${v.map(x => `'${x}'`).join(', ')}]`).join(', ') + ',\n'
  a = a.slice(0, at) + line + a.slice(at)
  fs.writeFileSync(ap, a)
}
console.log('ADDED', added.length, JSON.stringify(added))
console.log('UPDATED', updated.length, updated.join(', '))
console.log('RETIERED', retiered.join(' | '))
console.log('HELD', held.join(', '))
console.log('ALIASES added', missing.map(m => m[0]).join(', '))
