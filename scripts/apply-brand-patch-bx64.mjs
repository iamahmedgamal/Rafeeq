// BX64 (2026-12-03): Bel parent row flipped from albadeel-boycott-list to not-boycotted-verified — the list's own stated basis is French nationality, and Bel's disclosures show no Israeli entity.
import fs from 'node:fs'
const p = new URL('../src/data/boycottBrandReference.js', import.meta.url)
let s = fs.readFileSync(p, 'utf8')
const row = { brand: 'Bel', company: 'Groupe Bel SA (France, family-owned)', tier: 'not-boycotted-verified', source: 'https://www.groupe-bel.com/en/newsroom/press-releases/bel-reinforces-its-industrial-position-in-egypt/', checkedAt: '2026-12-03', note: 'BX64-001: Upgrades the 2026-12-01 albadeel-boycott-list row. The list\'s stated basis on its Kiri page is French nationality ("French products; France is among the biggest supporters of the Zionist entity"), not Israeli operations, a subsidiary, or a stake by Bel. Bel\'s own disclosures (international-presence page: 51 subsidiaries incl. Egypt production and distribution entities, no Israeli entity; January 2026 Egypt press release) and a wider search found no Israeli subsidiary or boycotted-company stake (Israeli "Bel" hits are Bel Fuse, electronics, unrelated). French nationality alone does not flip a company under the standing rules. Corroborating inconsistency: the same page recommends Greenland as an Egyptian alternative, and Greenland is 100% Lactalis (French) since 2019. NO.' }
const bs = s.indexOf('    "brand": "Bel"')
if (bs < 0) throw Error('Bel row not found')
const start = s.lastIndexOf('  {', bs)
const end = s.indexOf('\n  }', bs) + 4
s = s.slice(0, start) + JSON.stringify(row, null, 2).replace(/^/gm, '  ') + s.slice(end)
fs.writeFileSync(p, s)

const ap = new URL('../src/data/brandAliases.js', import.meta.url)
let a = fs.readFileSync(ap, 'utf8')
const anchor = "  'eva': ["
const at = a.indexOf(anchor)
if (at < 0) throw Error('alias anchor not found')
a = a.slice(0, at) + "  'bel': ['بيل'],\n" + a.slice(at)
fs.writeFileSync(ap, a)
console.log('Bel row flipped to not-boycotted-verified, alias بيل added')
