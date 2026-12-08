// BX65 (2026-12-03): 7 in-place evidence UPGRADES (Henkel parent, Persil, Pril, Fa, X-tra, Palette, Schwarzkopf — verdict unchanged YES, albadeel rationale superseded by Henkel's official 2025 shares list: Henkel Soad Ltd., Natanya, Israel, 100.00%) + 4 ADDs (Gliss, Pattex, Loctite via Henkel parent; Labello via Beiersdorf's Alpa-BDF JV). Bref held (no Egyptian retail evidence). Henkel PDF verified locally before merge.
import fs from 'node:fs'
import { BOYCOTT_BRAND_REFERENCE as R } from '../src/data/boycottBrandReference.js'
import { canonicalBrandKey } from '../src/data/brandAliases.js'
const HENKEL_PDF = 'https://www.henkel.com/resource/blob/2129454/38f49d631ea746157f71ce0cc50c0bee/data/2025-information-on-shares.pdf'
const REG = 'https://www.israel.com/companies/510494321'
const N25 = 'https://reports.beiersdorf.com/annual-report/2025/consolidated-financial-statements/notes-to-the-consolidated-financial-statements/notes-to-the-balance-sheet/non-controlling-interests.html'
const have = new Set(R.map(r => canonicalBrandKey(r.brand)))
const hnote = (id, extra) => `BX65-${id}: Verdict unchanged (YES); evidence upgraded from albadeel's German-nationality rationale to official grade: Henkel's own 2025 information-on-shares lists Henkel Soad Ltd., Natanya, Israel, 100.00% — a wholly-owned registered Israeli subsidiary (verified against the PDF), plus the israel.com registry page (510494321). ${extra}`
const rows = [
  { brand: 'Gliss', company: 'Henkel AG & Co. KGaA (Germany)', tier: 'israeli-registered-subsidiary', source: HENKEL_PDF, checkedAt: '2026-12-03', note: hnote('008', 'Gliss (Schwarzkopf) has Egyptian retail presence (amazon.eg listings); boycotted parent flips the brand. YES.') },
  { brand: 'Pattex', company: 'Henkel AG & Co. KGaA (Germany)', tier: 'israeli-registered-subsidiary', source: HENKEL_PDF, checkedAt: '2026-12-03', note: hnote('009', 'Pattex has Egyptian retail presence (amazon.eg listings); boycotted parent flips the brand. YES.') },
  { brand: 'Loctite', company: 'Henkel AG & Co. KGaA (Germany)', tier: 'israeli-registered-subsidiary', source: HENKEL_PDF, checkedAt: '2026-12-03', note: hnote('010', 'Loctite has Egyptian retail presence (amazon.eg listings); boycotted parent flips the brand. YES.') },
  { brand: 'Labello', company: 'Beiersdorf AG (Germany)', tier: 'israeli-registered-subsidiary', source: N25, checkedAt: '2026-12-03', note: 'BX65-011: Beiersdorf brand sold in Egypt (amazon.eg listings); in Israel via the Alpa-BDF joint venture — Beiersdorf Annual Report 2025 note 25 names Alpa-BDF Ltd as a consolidated subsidiary with non-controlling interests, Beiersdorf\'s global-presence page lists Israel/Alpa-BDF Ltd (Herzliya), and JV partner Alpa\'s own page lists NIVEA and Labello as its JV brands. YES.' },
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
upgrade('Henkel', { brand: 'Henkel', company: 'Henkel AG & Co. KGaA (Germany)', tier: 'israeli-registered-subsidiary', source: HENKEL_PDF, checkedAt: '2026-12-03', note: hnote('001', 'YES.') })
upgrade('Persil', { brand: 'Persil', company: 'Henkel AG & Co. KGaA (Germany)', tier: 'israeli-registered-subsidiary', source: HENKEL_PDF, checkedAt: '2026-12-03', note: hnote('002', 'Boycotted parent flips the brand. YES.') })
upgrade('Pril', { brand: 'Pril', company: 'Henkel AG & Co. KGaA (Germany)', tier: 'israeli-registered-subsidiary', source: HENKEL_PDF, checkedAt: '2026-12-03', note: hnote('003', 'Boycotted parent flips the brand. YES.') })
upgrade('فا Fa', { brand: 'فا Fa', company: 'Henkel AG & Co. KGaA (Germany)', tier: 'israeli-registered-subsidiary', source: HENKEL_PDF, checkedAt: '2026-12-03', note: hnote('004', 'Boycotted parent flips the brand. YES.') })
upgrade('اكسترا X.TRA', { brand: 'اكسترا X.TRA', company: 'Henkel AG & Co. KGaA (Germany)', tier: 'israeli-registered-subsidiary', source: 'https://www.henkel.com/our-businesses/xtra-49516', checkedAt: '2026-12-03', note: hnote('005', 'Henkel\'s own X-tra brand page plus Egyptian retail presence; boycotted parent flips the brand. YES.') })
upgrade('Palette', { brand: 'Palette', company: 'Henkel AG & Co. KGaA (Germany)', tier: 'israeli-registered-subsidiary', source: HENKEL_PDF, checkedAt: '2026-12-03', note: hnote('006', 'Boycotted parent flips the brand. YES.') })
upgrade('Schwarzkopf', { brand: 'Schwarzkopf', company: 'Henkel AG & Co. KGaA (Germany)', tier: 'israeli-registered-subsidiary', source: HENKEL_PDF, checkedAt: '2026-12-03', note: hnote('007', 'Boycotted parent flips the brand. YES.') })
const tail = s.lastIndexOf(']')
s = s.slice(0, tail).replace(/[\s,]*$/, '') + ',\n' + rows.map(a => JSON.stringify(a, null, 2).replace(/^/gm, '  ')).join(',\n') + '\n]\n'
fs.writeFileSync(p, s)

const ap = new URL('../src/data/brandAliases.js', import.meta.url)
let a = fs.readFileSync(ap, 'utf8')
const add = {
  'pril': ['بريل'],
  'palette': ['باليت'],
  'schwarzkopf': ['شوارزكوف', 'شفارزكوبف'],
  'gliss': ['جليس'],
  'pattex': ['باتكس'],
  'loctite': ['لوكتايت'],
  'labello': ['لابيلو']
}
const line = '  ' + Object.entries(add).map(([k, v]) => `'${k}': [${v.map(x => `'${x}'`).join(', ')}]`).join(', ') + ',\n'
const anchor = "  'eva': ["
const at = a.indexOf(anchor)
if (at < 0) throw Error('alias anchor not found')
a = a.slice(0, at) + line + a.slice(at)
fs.writeFileSync(ap, a)
console.log('added', rows.map(r => r.brand).join(', '), '| upgraded Henkel, Persil, Pril, فا Fa, اكسترا X.TRA, Palette, Schwarzkopf | 7 alias entries added')
