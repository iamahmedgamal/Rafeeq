import fs from 'fs'
const R = '/tmp/main-check'
const P = R + '/docs/data/boycott-corpus-2026-12-06.json'
const c = JSON.parse(fs.readFileSync(P, 'utf8'))

// Wrap & Roll flips now: Emirati nationality is a boycott reason from 17 December 2026.
const row = c.rows.find((r) => r.id === 'BX709-001')
row.bo = 'yes'
row.tier = 'owner-ruling'
row.tierSource = 'transcript'
row.tier_basis = 'YES. factor that decided it: nationality — the company is Emirati. Flour Masters, part of HMH Holding, manufactures, distributes and runs its brand portfolio from the United Arab Emirates and the GCC. Ahmed ruled on 17 December 2026 that the UAE is not supportive of Palestine and is counted with the boycott («الإمارات مش داعمة لفلسطين، فهي أنا بحسبها تبع المقاطعة. لما الشركة بتكون إماراتية فهي تبقى مقاطعة»). The Delaware corporate office is a place of registration only (R-17) and is not the reason for this verdict.'
row.note = (row.note || '') + ' 2026-12-17 (BX709): the verdict moved NO -> YES the same day, on Ahmed\'s new rule that an Emirati company is boycotted (R-18). The origin-and-operations evidence is unchanged; only the factor the verdict turns on changed.'
fs.writeFileSync(P, JSON.stringify(c, null, 1))

// R-18, with Ahmed's words, and R-17 kept consistent with it.
const RP = R + '/docs/data/boycott-rules.json'
const rules = JSON.parse(fs.readFileSync(RP, 'utf8'))
if (!rules.rules.some((r) => r.id === 'R-18')) {
  rules.rules.push({
    id: 'R-18',
    name: 'emirati-nationality-is-boycotted',
    text: 'An Emirati company is boycotted, on the same footing as an American or Israeli one. Where the company that owns the brand is Emirati, the brand is YES. This is a rule about nationality, so it is read with R-17: R-17 decides which nationality a company actually has (origin and operations, not the country of registration), and R-18 decides what an Emirati nationality means for the verdict.',
    evidence: 'Ahmed, 17 December 2026: «الإمارات مش داعمة لفلسطين، فهي أنا بحسبها تبع المقاطعة. لما الشركة بتكون إماراتية فهي تبقى مقاطعة. فامشي على النهج ده.» First applied to Wrap & Roll (BX709-001), which moved NO -> YES the same day.',
    decided_by: 'Ahmed, 2026-12-17',
  })
  rules.version = '1.9'
  rules.dated = '2026-12-17'
  rules.change_log = rules.change_log || []
  rules.change_log.push({
    version: '1.9',
    date: '2026-12-17',
    change: 'R-18 added: Emirati nationality is a boycott reason (Ahmed, 17 December 2026). Measured before applying: 51 corpus rows are bo=no with an Emirati owner and become YES; 3 rows mention the UAE only as a market and do not move; 25 rows already YES mention the UAE. The 51 wait for Ahmed to see the size of the change before they are flipped.',
  })
  fs.writeFileSync(RP, JSON.stringify(rules, null, 2))
  console.log('R-18 added, rules version 1.9')
}
console.log('Wrap & Roll now:', c.rows.find((r) => r.id === 'BX709-001').bo)
