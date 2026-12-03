// BX61 (2026-12-03): Egyptian food brands NO — olive oil, organic, chocolate, cheese.
import fs from 'node:fs'
import { BOYCOTT_BRAND_REFERENCE as R } from '../src/data/boycottBrandReference.js'
import { canonicalBrandKey } from '../src/data/brandAliases.js'
const have = new Set(R.map(r => canonicalBrandKey(r.brand)))
const rows = [
  { brand: 'Wadi Food', company: 'Wadi Food Industries (Egyptian)', tier: 'egypt-local-verified', source: 'https://www.wadi-food.com/ar/about', checkedAt: '2026-12-03', note: 'BX61-001: Egyptian olive-oil producer; own about and product pages (wadi-food.com/ar/products/olive-oil). Egyptian-owned, NO.' },
  { brand: 'Isis Organic', company: 'Isis Company, SEKEM Group (Egyptian)', tier: 'egypt-local-verified', source: 'https://sekem.com/en/economy/sekem-companies/', checkedAt: '2026-12-03', note: 'BX61-002: SEKEM lists Isis among its companies (sekem.com economy page, Arabic company page too); isisorganic.com confirms the Egyptian organic brand. NO.' },
  { brand: 'Covertina', company: 'Covertina Company (Egyptian, since 1963)', tier: 'egypt-local-verified', source: 'https://www.covertina.com/aboutus', checkedAt: '2026-12-03', note: 'BX61-003: Egyptian chocolate maker since 1963; own about page plus Wikipedia (كوفر تينا) and Rosa El Youssef profile. NO.' },
  { brand: 'Greenland', company: 'Greenland (100% Lactalis-Halawa since 2019; Groupe Lactalis, France)', tier: 'not-boycotted-verified', source: 'https://enterpriseam.com/egypt/2019/01/23/lactalis-halawa-acquires-100-of-egyptian-cheesemaker-greenland/', checkedAt: '2026-12-03', note: 'BX61-004: Lactalis (French) owns Greenland outright (Enterprise + just-food, 2019). Lactalis has no Israeli subsidiary; its only Israel link found is kosher export shipments (import-grade, ruled not boycotted). NO.' },
  { brand: 'Labanita', company: 'Mansour for Food Industries (Egyptian)', tier: 'egypt-local-verified', source: 'https://buymassry.com/mansour/labanita-triangle-processed-cheese-by-mansour/', checkedAt: '2026-12-03', note: 'BX61-005: Egyptian dairy brand; retailer listing names Mansour as producer and the Pillars Egypt dairy-market research (pillars-eg.com PDF, 2020) covers Labanita among Egyptian players. No official brand page found; evidence is retailer + market research. NO.' }
].filter(r => { const k = canonicalBrandKey(r.brand); if (have.has(k)) { console.log('skip existing', r.brand); return false } have.add(k); return true })
const p = new URL('../src/data/boycottBrandReference.js', import.meta.url)
let s = fs.readFileSync(p, 'utf8')
const tail = s.lastIndexOf(']')
s = s.slice(0, tail).replace(/[\s,]*$/, '') + ',\n' + rows.map(a => JSON.stringify(a, null, 2).replace(/^/gm, '  ')).join(',\n') + '\n]\n'
fs.writeFileSync(p, s)

const ap = new URL('../src/data/brandAliases.js', import.meta.url)
let a = fs.readFileSync(ap, 'utf8')
const add = {
  'wadi food': ['وادي فود'],
  'isis organic': ['ايزيس', 'إيزيس'],
  'covertina': ['كوفرتينا'],
  'greenland': ['جرين لاند', 'جرينلاند'],
  'labanita': ['لبنيتا']
}
const line = '  ' + Object.entries(add).map(([k, v]) => `'${k}': [${v.map(x => `'${x}'`).join(', ')}]`).join(', ') + ',\n'
const anchor = "  'eva': ["
const at = a.indexOf(anchor)
if (at < 0) throw Error('alias anchor not found')
a = a.slice(0, at) + line + a.slice(at)
fs.writeFileSync(ap, a)
console.log('added', rows.map(r => r.brand).join(', '), '| aliases added')
