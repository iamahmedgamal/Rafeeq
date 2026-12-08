// BX63 (2026-12-03): Kiri and La Vache qui rit upgraded in place from albadeel-boycott-list to NO on official-grade Bel evidence; Shaheen Coffee and Abdel Maboud coffee added as Egyptian NO. NADEC held by the agent (no Egyptian retail evidence) — not added. The 'Bel' parent row keeps its listing pending an explicit ruling.
import fs from 'node:fs'
import { BOYCOTT_BRAND_REFERENCE as R } from '../src/data/boycottBrandReference.js'
import { canonicalBrandKey } from '../src/data/brandAliases.js'
const have = new Set(R.map(r => canonicalBrandKey(r.brand)))
const rows = [
  { brand: 'Shaheen Coffee', company: 'Shaheen Coffee (Egyptian family, est. 1937)', tier: 'egypt-local-verified', source: 'https://shaheencoffee.com/ar/pages/about', checkedAt: '2026-12-03', note: 'BX63-003: Egyptian coffee roaster/retailer; own about page (founded 1937, third-generation family) and branch pages. Egyptian-owned, NO.' },
  { brand: 'Abdel Maboud', company: 'Abdelmaboud Elmalek Elsaleh Coffee (Egyptian)', tier: 'egypt-local-verified', source: 'https://www.abdelmaboud.com/', checkedAt: '2026-12-03', note: 'BX63-004: Historic Cairo coffee brand (80+ years) with its own store (abdelmaboud.com; Al-Yemeni Cafe Abdelmaboud). Egyptian-owned, NO.' },
].filter(r => { const k = canonicalBrandKey(r.brand); if (have.has(k)) { console.log('skip existing', r.brand); return false } have.add(k); return true })
const p = new URL('../src/data/boycottBrandReference.js', import.meta.url)
let s = fs.readFileSync(p, 'utf8')
const upgrade = (brand, row) => {
  const bs = s.indexOf(`    "brand": "${brand}"`)
  if (bs < 0) throw Error(brand + ' row not found')
  const start = s.lastIndexOf('  {', bs)
  const end = s.indexOf('\n  }', bs) + 4
  s = s.slice(0, start) + JSON.stringify(row, null, 2).replace(/^/gm, '  ') + s.slice(end)
}
upgrade('Kiri', { brand: 'Kiri', company: 'Groupe Bel (France), Bel Egypt (own 10th of Ramadan plant)', tier: 'not-boycotted-verified', source: 'https://www.groupe-bel.com/en/newsroom/press-releases/bel-reinforces-its-industrial-position-in-egypt/', checkedAt: '2026-12-03', note: 'BX63-001: Upgrades the 2026-12-01 albadeel-boycott-list row. Bel\'s own press release (January 2026) documents Bel Egypt\'s 10th of Ramadan plant producing Kiri; Bel\'s international-presence page lists no Israeli entity and none was found (Israeli "Bel" hits are Bel Fuse, electronics, unrelated). French parent, NO.' })
upgrade('La Vache qui rit', { brand: 'La Vache qui rit', company: 'Groupe Bel (France), Bel Egypt (own 10th of Ramadan plant)', tier: 'not-boycotted-verified', source: 'https://www.groupe-bel.com/en/newsroom/press-releases/bel-reinforces-its-industrial-position-in-egypt/', checkedAt: '2026-12-03', note: 'BX63-002: Upgrades the 2026-12-01 albadeel-boycott-list row. Same Bel basis as Kiri (BX63-001): the press release names The Laughing Cow among the six brands produced at 10th of Ramadan; no Israeli subsidiary found. French parent, NO.' })
const tail = s.lastIndexOf(']')
s = s.slice(0, tail).replace(/[\s,]*$/, '') + ',\n' + rows.map(a => JSON.stringify(a, null, 2).replace(/^/gm, '  ')).join(',\n') + '\n]\n'
fs.writeFileSync(p, s)

const ap = new URL('../src/data/brandAliases.js', import.meta.url)
let a = fs.readFileSync(ap, 'utf8')
const add = {
  'kiri': ['كيري'],
  'la vache qui rit': ['البقرة الضاحكة', 'the laughing cow', 'laughing cow'],
  'shaheen coffee': ['بن شاهين'],
  'abdel maboud': ['بن عبد المعبود', 'عبد المعبود', 'عبدالمعبود']
}
const line = '  ' + Object.entries(add).map(([k, v]) => `'${k}': [${v.map(x => `'${x}'`).join(', ')}]`).join(', ') + ',\n'
const anchor = "  'eva': ["
const at = a.indexOf(anchor)
if (at < 0) throw Error('alias anchor not found')
a = a.slice(0, at) + line + a.slice(at)
fs.writeFileSync(ap, a)
console.log('added', rows.map(r => r.brand).join(', '), '| upgraded Kiri + La Vache qui rit in place, 4 alias entries added')
