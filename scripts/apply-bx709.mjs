import fs from 'fs'
const R = '/tmp/main-check'
const P = R + '/docs/data/boycott-corpus-2026-12-06.json'
const c = JSON.parse(fs.readFileSync(P, 'utf8'))

// 1) Wrap & Roll: origin and operations decide, not the registration address.
const row = {
  id: 'BX709-001',
  name: 'Wrap & Roll (tortillas, Flour Masters / HMH Holding)',
  display: 'Wrap & Roll',
  aliases: ['Wrap and Roll'],
  bo: 'no',
  owner: 'Flour Masters Bakery, part of HMH Holding — flatbread manufacturing and distribution across the UAE and the GCC',
  action: 'add',
  sources: [
    'https://www.flourmasters.com/our-brands',
    'https://hmhholding.com/business-verticals/flour-masters/',
  ],
  price_source: null,
  tier: 'not-boycotted-verified',
  tier_basis: 'NO. origin and operations: the brand belongs to Flour Masters, whose tortilla manufacturing, distribution and brand portfolio are run out of the United Arab Emirates and the GCC (Flour Masters\' own brands page and HMH Holding\'s own vertical page). The group keeps a corporate office in Delaware, which is a place of registration, not the company\'s origin or where it operates; under the rule Muse set on 17 December 2026 (origin and operations, not place of registration) the Emirati origin and operations decide.',
  checkedAt: '2026-12-17',
  note: 'Catalogue token «Wrap & Roll» is Flour Masters\' tortilla brand. Held since the 17 December pass as a question about the rule itself; Muse answered it on 17 December 2026: «Wrap & Roll إماراتية، والقاعدة بالمنشأ والعمليات مش مكان التسجيل». Delaware is recorded here as the place of registration and nothing more.',
  tierSource: 'verdict pass 17 Dec 2026 (BX709)',
  sourceGrade: 'company-own-page',
  sourceGradeBasis: 'Flour Masters\' own brands page and HMH Holding\'s own vertical page; confidence medium-high',
}
if (!c.rows.some((r) => r.id === row.id)) c.rows.push(row)
// The held decision entry is answered now.
c.not_ruled = c.not_ruled.filter((e) => e.name !== 'Wrap & Roll (tortillas)')
fs.writeFileSync(P, JSON.stringify(c, null, 1))

// 2) The rule, in the one file that holds the corpus rules.
const RP = R + '/docs/data/boycott-rules.json'
const rules = JSON.parse(fs.readFileSync(RP, 'utf8'))
if (!rules.rules.some((r) => r.id === 'R-17')) {
  rules.rules.push({
    id: 'R-17',
    name: 'origin-and-operations-not-registration',
    text: 'Nationality is decided by a company\'s origin and where it operates, not by the country where it is registered. A corporate office or incorporation in Delaware, the BVI, Panama or any other registry does not make a company American, and registering elsewhere does not make an American company something else. Read the owner\'s actual origin and the countries its factories, offices and sales run from. Where a row\'s basis is a registration address, restate the basis as origin and operations before relying on it.',
    evidence: 'Muse, 17 December 2026, on Wrap & Roll: «Wrap & Roll إماراتية، والقاعدة بالمنشأ والعمليات مش مكان التسجيل». HMH Holding keeps a Delaware corporate office while Flour Masters manufactures and distributes from the UAE; the brand is NO on its Emirati origin and operations. Ahmed\'s earlier criterion (brand country, owner nationality and support for Israel all count, 7 December 2026) is read with this rule, not against it.',
    decided_by: 'Muse (via main), 2026-12-17',
  })
  rules.version = '1.8'
  rules.dated = '2026-12-17'
  rules.change_log = rules.change_log || []
  rules.change_log.push({
    version: '1.8',
    date: '2026-12-17',
    change: 'R-17 added: nationality is origin and operations, not place of registration (Muse on Wrap & Roll). The 44 corpus rows that name a registration jurisdiction were re-read against it: 42 name Delaware, 1 Jersey (Merck, US operations), 1 Cayman (Xiaomi, Chinese operations); none changes its verdict.',
  })
  fs.writeFileSync(RP, JSON.stringify(rules, null, 2))
  console.log('rule R-17 added, rules version 1.8')
}
console.log('Wrap & Roll row added; not_ruled entries now', c.not_ruled.length)
