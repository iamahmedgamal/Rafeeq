import fs from 'fs'
const P = '/tmp/main-check/docs/data/boycott-corpus-2026-12-06.json'
const c = JSON.parse(fs.readFileSync(P, 'utf8'))
const kept = c.rows.find((r) => r.id === 'BX511-016')
console.log('kept:', kept.name, '|', kept.bo, '|', kept.owner, '|', (kept.aliases || []).join(','), '|', (kept.sources || [])[0])
const mine = c.rows.find((r) => r.id === 'BX705-002')
mine.action = 'retire'
mine.retired_into = 'BX511-016'
mine.note = `RETIRED, duplicate: BX511-016 already answers this company (the Yemeni Company for Light Food Industries, Al-Aqel group) with the same verdict and a source. The retirement moves the catalogue spelling onto that row.`
kept.aliases = kept.aliases || []
for (const a of ['الشركة اليمنية لصناعة الأغذية الخفيفة', 'Yemeni Company for Snack Food Industries']) if (!kept.aliases.includes(a)) kept.aliases.push(a)
if (!(kept.sources || []).includes('https://yemensnackfood.com/')) kept.sources = [...(kept.sources || []), 'https://yemensnackfood.com/']
kept.note = (kept.note || '') + ' 2026-12-17 (BX705): the catalogue carries the company name in a second spelling; it was added as an alias, and the company\'s own site as a second source. Verdict unchanged.'
fs.writeFileSync(P, JSON.stringify(c, null, 1))
console.log('retired BX705-002 into BX511-016')
