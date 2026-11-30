// Applies research brand patches (A, C, D, E v2, F v2, G) to src/data/boycottBrandReference.js with holds. Data only.
import fs from 'node:fs'
import { BOYCOTT_BRAND_REFERENCE as R } from '../src/data/boycottBrandReference.js'
import { canonicalBrandKey } from '../src/data/brandAliases.js'
const D = '/downloads/'
const HOLD = new Set(['Fayroz', 'Liguori', 'Labanita', 'EVA Cosmetics', 'Lametna', 'Kenton', 'Evian', 'Kiri', 'Maybelline New York', 'Cerave', 'Danon', 'Danone oiko', 'Thiriet', 'Shea Moisture', 'Tropicana', 'Velveta', 'Phillip Morr', 'Dina Farm', 'Butlers', 'Aroy-D', 'Argeta', 'Compal', 'Isispharma', 'La Vache qui rit', 'Garnier', 'Tic Tac', 'Power Crunch', 'Halawani Bros', 'Halwani Broa', 'Tasty', 'Nutrifit', 'Rehana', 'Sofianopoulo'])
const load = f => { const d = JSON.parse(fs.readFileSync(D + f, 'utf8')); return (d.updates || d).map(u => u.to ? { brand: u.brand, label: u.to === 'not-boycotted-verified' ? 'not_boycotted' : 'boycott', tierOut: u.to, owner: u.company, sources: u.sources, checked: u.checkedAt } : u) }
const files = ['brand-patch-2026-11-30-a-0a6eded3.json', 'brand-patch-2026-11-30-c-48f9a519.json', 'brand-patch-2026-11-30-d-c9963056.json', 'rafeeq-brands-151-330-v2-bb1833b7.json', 'patch_rows_331-510_partial2-1b2ea69c.json', 'patch_511_781_final-e5ae8a96.json']
const have = new Map(R.map(r => [canonicalBrandKey(r.brand), r]))
const add = [], skip = []
for (const f of files) for (const u of load(f)) {
  if (!u.label) { skip.push([u.brand, 'owner only, no label']); continue }
  if (HOLD.has(u.brand)) { skip.push([u.brand, 'held']); continue }
  const tier = u.tierOut || (u.label === 'not_boycotted' ? 'not-boycotted-verified' : /albadeel/.test(u.tier) ? 'albadeel-boycott-list' : 'us-parent-rule')
  const src = (u.sources || []).find(s => /^https:\/\//.test(s))
  if (!src) { skip.push([u.brand, 'no https source']); continue }
  const k = canonicalBrandKey(u.brand), ex = have.get(k)
  if (ex) { skip.push([u.brand, 'exists as ' + ex.brand + ' / ' + ex.tier + (ex.tier !== tier ? ' (TIER DIFFERS from patch ' + tier + ')' : '')]); continue }
  let company = String(u.owner || '').trim() + (u.country ? ' (' + u.country + ')' : '')
  if (/^Bake rol/i.test(u.brand)) company = 'Edita Food Industries, controlled by Quantum Investment B.V. (Dutch holding of the Berzi family) about 49%; Egyptian-based'
  const row = { brand: u.brand, company, tier, source: src, checkedAt: u.checked || u.checkedAt || '2026-11-30' }
  add.push(row); have.set(k, row)
}
const p = new URL('../src/data/boycottBrandReference.js', import.meta.url)
let s = fs.readFileSync(p, 'utf8'); const i = s.indexOf('  ...IDENTITY_BRAND_REFERENCE')
const before = s.slice(0, i).replace(/[\s,]*$/, '')
s = before + ',\n' + add.map(a => JSON.stringify(a, null, 2).replace(/^/gm, '  ')).join(',\n') + ',\n' + s.slice(i)
fs.writeFileSync(p, s)
console.log('added', add.length); console.log(add.map(a => a.brand + ':' + a.tier).join('; ')); console.log('SKIPPED'); for (const x of skip) console.log(' ', x.join(' | '))
