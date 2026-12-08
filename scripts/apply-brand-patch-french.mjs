// French-owner brands, Ahmed 30/11 (voice, via parent): Garnier, Kiri, Evian are boycott. Others applied only where albadeel lists the brand or its parent.
// Held (not applied): Isispharma, Thiriet. Sources are albadeel pages plus an owner page.
import fs from 'node:fs'
import { BOYCOTT_BRAND_REFERENCE as R } from '../src/data/boycottBrandReference.js'
import { canonicalBrandKey } from '../src/data/brandAliases.js'
const A = 'https://albadeel.org/'
const rows = [
  { brand: 'Evian', company: 'Danone (France)', source: A + '%d8%a5%d9%8a%d9%81%d9%8a%d8%a7%d9%86-evian/' },
  { brand: 'Kiri', company: 'Bel Group (France)', source: A + '%d9%83%d9%8a%d8%b1%d9%8a-kiri/' },
  { brand: 'Maybelline', company: "L'Oréal (France)", source: A + 'maybelline-%d9%85%d9%8a%d8%a8%d9%8a%d9%84%d9%8a%d9%86/' },
  { brand: 'Cerave', company: "L'Oréal (France)", source: A + 'cerave-%d8%b3%d9%8a%d8%b1%d8%a7%d9%81%d9%8a/' },
  { brand: 'Garnier', company: "L'Oréal (France)", source: A + 'loreal-%d9%85%d9%86%d8%aa%d8%ac%d8%a7%d8%aa-%d9%84%d9%88%d8%b1%d9%8a%d8%a7%d9%84/' },
  // Bel and La Vache qui rit: Ahmed said yes (relayed by parent, 30/11). albadeel lists La Vache qui rit; Bel is its maker (Bel Group).
  { brand: 'La Vache qui rit', company: 'Bel Group (France)', source: A + '%d9%84%d8%a7%d9%81%d8%a7%d8%b4-%d9%83%d9%8a%d8%b1%d9%8a-la-vache-qui-rit/' },
  { brand: 'Bel', company: 'Bel Group (France)', source: A + '%d9%84%d8%a7%d9%81%d8%a7%d8%b4-%d9%83%d9%8a%d8%b1%d9%8a-la-vache-qui-rit/' },
  { brand: 'Danone Oikos', company: 'Danone (France)', source: A + '%d8%af%d8%a7%d9%86%d9%88%d9%86-danone/' },
].map(r => ({ ...r, tier: 'albadeel-boycott-list', checkedAt: '2026-11-30' }))
const p = new URL('../src/data/boycottBrandReference.js', import.meta.url)
let s = fs.readFileSync(p, 'utf8'); const i = s.indexOf('  ...IDENTITY_BRAND_REFERENCE')
const add = rows.filter(r => !R.some(x => canonicalBrandKey(x.brand) === canonicalBrandKey(r.brand)))
if (!add.length) { console.log('nothing to add'); process.exit(0) }
s = s.slice(0, i).replace(/[\s,]*$/, '') + ',\n' + add.map(r => JSON.stringify(r, null, 2).replace(/^/gm, '  ')).join(',\n') + ',\n' + s.slice(i)
fs.writeFileSync(p, s); console.log('added', add.map(r => r.brand).join(', '))
