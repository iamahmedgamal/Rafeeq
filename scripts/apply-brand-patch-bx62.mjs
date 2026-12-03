// BX62 (2026-12-03): closes held President/Lactalis item; Montana, El Gawhara, Watania Poultry Egypt — all NO.
import fs from 'node:fs'
import { BOYCOTT_BRAND_REFERENCE as R } from '../src/data/boycottBrandReference.js'
import { canonicalBrandKey } from '../src/data/brandAliases.js'
const have = new Set(R.map(r => canonicalBrandKey(r.brand)))
const rows = [
  { brand: 'Montana', company: 'Maamoun Group (Egyptian family group)', tier: 'egypt-local-verified', source: 'https://www.montanaeg.com/ar/about', checkedAt: '2026-12-03', note: 'BX62-002: Montana frozen foods; own about page (family frozen-food maker since 1985) and the Maamoun Group brand page (maamoungrp.com/montana.html). Egyptian-owned, NO.' },
  { brand: 'El Gawhara', company: 'El Gawhara for Food Industries (Egyptian)', tier: 'egypt-local-verified', source: 'https://www.foodtodayeg.com/Section-163/%D8%B5%D9%86%D8%A7%D8%B9%D8%A7%D8%AA-%D8%BA%D8%B0%D8%A7%D8%A6%D9%8A%D8%A9/%D8%B9%D8%A7%D8%AF%D9%84-%D8%B3%D9%84%D8%A7%D9%85%D8%A9-%D8%AE%D9%84%D8%A7%D9%84-%D9%86%D8%AF%D9%88%D8%A9-food-today-%D8%A7%D9%84%D8%AC%D9%88%D9%87%D8%B1%D8%A9-%D8%AA%D9%86%D8%AA%D8%AC-6-%D8%A3%D8%B7%D9%86%D8%A7%D9%86-%D8%B4%D9%8A%D8%A8%D8%B3-%D9%81%D9%8A-%D8%A7%D9%84%D8%B3%D8%A7%D8%B9%D8%A9-20573', checkedAt: '2026-12-03', note: 'BX62-003: Oils and snacks; Food Today coverage of El Gawhara chips production plus Egyptian export-portal company listing (expoegypt.gov.eg, http only). Egyptian-owned, NO.' },
  { brand: 'Watania Poultry', company: 'Watania Poultry Co. (Egyptian)', tier: 'egypt-local-verified', source: 'https://almalnews.com/348913/%D8%AF%D9%88%D8%A7%D8%AC%D9%86-%D8%A7%D9%84%D9%88%D8%B7%D9%86%D9%8A%D8%A9-%D8%A7%D9%84%D8%AD%D8%B5%D8%A9-%D8%A7%D9%84%D8%B3%D9%88%D9%82%D9%8A%D8%A9-%D9%84%D9%84%D8%B4%D8%B1%D9%83%D8%A9-%D8%AA%D8%A8%D9%84%D8%BA-45/', checkedAt: '2026-12-03', note: 'BX62-004: Egyptian poultry company; Al Mal and Alam Al Business coverage of its EGX IPO (Hermes managing) and market share; no EGX issuer page verified, so no listing claim. Egyptian, NO. Distinct from Saudi Arabia\'s Al Watania Poultry (alwatania.sa) and Jordan\'s National Poultry Co. (nationalpoultry.com, Amman, ASE) — do not merge the records.' }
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
upgrade('Président', { brand: 'Président', company: 'Groupe Lactalis (France), Lactalis Egypt', tier: 'not-boycotted-verified', source: 'https://www.carrefouregypt.com/mafegy/en/c/04080', checkedAt: '2026-12-03', note: 'BX62-001: Closes the BX54 held item. Egypt retail presence now evidenced (Carrefour Egypt brand category + SKUs); owner is Lactalis (French), whose Egypt footprint includes the Greenland acquisition, and no Israeli subsidiary was found (BX61 flag: only kosher export shipments, import-grade). NO. (Upgrades the 2026-11-27 row, which had only the Lactalis corporate page.)' })
const tail = s.lastIndexOf(']')
s = s.slice(0, tail).replace(/[\s,]*$/, '') + ',\n' + rows.map(a => JSON.stringify(a, null, 2).replace(/^/gm, '  ')).join(',\n') + '\n]\n'
fs.writeFileSync(p, s)

const ap = new URL('../src/data/brandAliases.js', import.meta.url)
let a = fs.readFileSync(ap, 'utf8')
// extend the pre-existing president alias entry, then add the three new ones
const pres = a.indexOf("'president': [")
if (pres < 0) throw Error('president alias not found')
const presEnd = a.indexOf('],', pres) + 1
a = a.slice(0, presEnd).replace(/]$/, ", 'بريزيدان']") + a.slice(presEnd)
const add = {
  'montana': ['مونتانا'],
  'el gawhara': ['الجوهرة'],
  'watania poultry': ['دواجن الوطنية', 'الوطنية للدواجن']
}
const line = '  ' + Object.entries(add).map(([k, v]) => `'${k}': [${v.map(x => `'${x}'`).join(', ')}]`).join(', ') + ',\n'
const anchor = "  'eva': ["
const at = a.indexOf(anchor)
if (at < 0) throw Error('alias anchor not found')
a = a.slice(0, at) + line + a.slice(at)
fs.writeFileSync(ap, a)
console.log('added', rows.map(r => r.brand).join(', '), '| upgraded Président, president alias extended, 3 aliases added')
