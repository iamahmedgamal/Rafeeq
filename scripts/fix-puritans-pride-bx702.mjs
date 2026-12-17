import fs from 'fs'
const T = '/tmp/main-check/scripts/templates/boycottTiers.js'
let t = fs.readFileSync(T, 'utf8')
if (!t.includes('"parent-company-rule"')) {
  t = t.replace(
    '  "us-parent-rule": {',
    `  "parent-company-rule": {
    "ar": "مقاطعة وفق قاعدة الشركة الأم: العلامة تابعة لشركة أم مقاطعة",
    "en": "Boycotted under the parent-company rule: the brand belongs to a boycotted parent",
    "kind": "boycott",
    "tone": "boycott"
  },
  "us-parent-rule": {`
  )
  fs.writeFileSync(T, t)
  console.log('tier added to the vocabulary template')
}
const P = '/tmp/main-check/docs/data/boycott-corpus-2026-12-06.json'
const c = JSON.parse(fs.readFileSync(P, 'utf8'))
const row = c.rows.find((r) => r.id === 'MIG462-077')
row.tier = 'parent-company-rule'
row.sources = ['https://www.nestlehealthscience.com/brands/puritans-pride']
row.tier_basis = 'YES under the parent-company rule Ahmed stated on 29 November 2026 («اي حاجة الشركة الام مقاطعة ف اللي تحتها مقاطعة»), applied through the parent he named himself as boycotted: Nestlé (Nescafé under Nestlé, 29 November). Puritan\'s Pride is listed as a brand of Nestlé Health Science, so the brand is boycotted with its parent, whatever the brand\'s own country of origin.'
row.note = `Factor that decided it: the parent, Nestlé Health Science (Nestlé), which Ahmed ruled boycotted. Source restored 2026-12-17 (BX702): Nestlé Health Science's own brand page lists Puritan's Pride, so the page proves the ownership the rule turns on. The row was on us-parent-rule, which was the wrong basis — the parent is Swiss, not American; the verdict does not change, only the factor recorded for it. The page removed in BX-CITE-01 was a Nestlé water page for a different product and is not reused.`
fs.writeFileSync(P, JSON.stringify(c, null, 1))
console.log('MIG462-077 ->', row.tier, row.sources[0])
