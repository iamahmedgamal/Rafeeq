// BX60 (2026-12-03): Egyptian personal care locals NO (Sanita new; EVA + Zeina evidence upgrades) + St. Ives YES.
import fs from 'node:fs'
import { BOYCOTT_BRAND_REFERENCE as R } from '../src/data/boycottBrandReference.js'
import { canonicalBrandKey } from '../src/data/brandAliases.js'
const have = new Set(R.map(r => canonicalBrandKey(r.brand)))
const rows = [
  { brand: 'Sanita', company: 'Sanita for Consumer Products (Egyptian)', tier: 'egypt-local-verified', source: 'https://sanita-egypt.com/ar/', checkedAt: '2026-12-03', note: 'BX60-003: Own Egyptian site plus Made in Egypt platform factory listing. Egyptian-owned, NO.' },
  { brand: 'St. Ives', company: 'Unilever (MEA) / Elida Beauty, Yellow Wood Partners (US, NA+EU since Jun 2024)', tier: 'israeli-registered-subsidiary', source: 'https://en.wikipedia.org/wiki/Unilever_Israel', checkedAt: '2026-12-03', note: 'BX60-004: YES under either ownership reading: the Egyptian market is served under Unilever (Unilever Israel subsidiary), and where St. Ives moved with Elida Beauty (NA/EU, sale completed June 2024 per unilever.com + yellowwoodpartners.com releases) the new owner is Yellow Wood Partners, a US firm (us-parent rule). Sold at Noon and Jumia Egypt.' }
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
upgrade('EVA', { brand: 'EVA', company: 'EVA Cosmetics (Egypt)', tier: 'egypt-local-verified', source: 'https://eva-cosmetics.com/ar/%D8%AA%D8%B9%D8%B1%D9%81-%D8%B9%D9%84%D9%8A-%D9%85%D8%AC%D9%84%D8%B3-%D8%A7%D9%84%D8%A5%D8%AF%D8%A7%D8%B1%D8%A9/', checkedAt: '2026-12-03', note: 'BX60-001: Egyptian cosmetics company (own board page + Egyptian export portal expoegypt.gov.eg listing + Al Borsa factory-expansion coverage). Egyptian-owned, NO.' })
upgrade('Zeina', { brand: 'Zeina', company: 'Zeina Group (Egyptian)', tier: 'egypt-local-verified', source: 'https://zeinagroup.com/', checkedAt: '2026-12-03', note: 'BX60-002: Egyptian tissue manufacturer; own site plus Tissue World Magazine operations interview. NO.' })
const tail = s.lastIndexOf(']')
s = s.slice(0, tail).replace(/[\s,]*$/, '') + ',\n' + rows.map(a => JSON.stringify(a, null, 2).replace(/^/gm, '  ')).join(',\n') + '\n]\n'
fs.writeFileSync(p, s)
console.log('added', rows.map(r => r.brand).join(', '), '| upgraded EVA + Zeina')
