// Birell: boycott per Ahmed 27/11 (memory rafeeq-boycott-criteria.md), label source albadeel. No Pepsi wording.
import fs from 'node:fs'
import { BOYCOTT_BRAND_REFERENCE as R } from '../src/data/boycottBrandReference.js'
import { canonicalBrandKey } from '../src/data/brandAliases.js'
if (R.some(r => canonicalBrandKey(r.brand) === canonicalBrandKey('Birell'))) { console.log('exists'); process.exit(0) }
const row = { brand: 'Birell', company: 'Al Ahram Beverages Company (Heineken Group, Netherlands)', tier: 'albadeel-boycott-list', source: 'https://albadeel.org/%d8%a8%d9%8a%d8%b1%d9%8a%d9%84-birell/', checkedAt: '2026-11-30' }
const p = new URL('../src/data/boycottBrandReference.js', import.meta.url)
let s = fs.readFileSync(p, 'utf8'); const i = s.indexOf('  ...IDENTITY_BRAND_REFERENCE')
s = s.slice(0, i).replace(/[\s,]*$/, '') + ',\n' + JSON.stringify(row, null, 2).replace(/^/gm, '  ') + ',\n' + s.slice(i)
fs.writeFileSync(p, s); console.log('added Birell')
