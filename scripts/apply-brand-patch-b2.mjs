// Patch B2 (Temmy's via Kellanova/Mars) and Ferrero brands under the parent rule (albadeel lists Ferrero). Run once on top of apply-brand-patches.mjs.
import fs from 'node:fs'
import { BOYCOTT_BRAND_REFERENCE as R } from '../src/data/boycottBrandReference.js'
import { canonicalBrandKey } from '../src/data/brandAliases.js'
const have = new Set(R.map(r => canonicalBrandKey(r.brand)))
const FERRERO = 'https://albadeel.org/%d8%b4%d9%88%d9%83%d9%88%d9%84%d8%a7%d8%aa%d8%a9-%d9%83%d9%8a%d9%86%d8%af%d8%b1-kinder-chocolate/'
const rows = [
  ...["Temmy's", 'Temmy’s', 'Temmy'].map(brand => ({ brand, company: 'Mass Food SAE, Kellanova, now Mars (US)', tier: 'us-parent-rule', source: 'https://www.mars.com/news-and-stories/press-releases-statements/mars-completes-acquisition-of-kellanova', checkedAt: '2026-11-30' })),
  { brand: 'Tic Tac', company: 'Ferrero Group (Italy). Ownership: ferrero.com/us/en/our-brands/tic-tac', tier: 'albadeel-boycott-list', source: FERRERO, checkedAt: '2026-11-30' },
  { brand: 'Power Crunch', company: 'Ferrero Group (Italy), acquired Jan 2025. Ownership: ferrero.com news', tier: 'albadeel-boycott-list', source: FERRERO, checkedAt: '2026-11-30' }
].filter(r => { const k = canonicalBrandKey(r.brand); if (have.has(k)) return false; have.add(k); return true })
const p = new URL('../src/data/boycottBrandReference.js', import.meta.url)
let s = fs.readFileSync(p, 'utf8'); const i = s.indexOf('  ...IDENTITY_BRAND_REFERENCE')
s = s.slice(0, i).replace(/[\s,]*$/, '') + ',\n' + rows.map(a => JSON.stringify(a, null, 2).replace(/^/gm, '  ')).join(',\n') + ',\n' + s.slice(i)
fs.writeFileSync(p, s); console.log('added', rows.map(r => r.brand).join(', '))
