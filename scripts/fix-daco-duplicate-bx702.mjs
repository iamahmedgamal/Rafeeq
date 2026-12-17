import fs from 'fs'
const P = '/tmp/main-check/docs/data/boycott-corpus-2026-12-06.json'
const c = JSON.parse(fs.readFileSync(P, 'utf8'))
const mine = c.rows.find((r) => r.id === 'BX702-003')
const kept = c.rows.find((r) => r.id === 'BX541-035')
kept.sources = [
  ...(kept.sources || []),
  'https://dacobello.com/pages/amandes-de-france',
  'https://dacobello.com/',
]
kept.note = (kept.note || '') + ' 2026-12-17 (BX702): the catalogue spelling «Dacco bello» resolves to this row; the company\'s own site was added as a second source (it states the 1974 French dried-fruit house and the French almond chain). Verdict unchanged.'
mine.action = 'retire'
mine.retired_into = 'BX541-035'
mine.note = `RETIRED, duplicate: BX541-035 already answers Daco Bello with the same verdict (no) and a French business-directory source, and this pass added the company's own site to it. The catalogue token is spelled «Dacco bello»; the retirement moves that spelling onto BX541-035 so the token resolves there.`
fs.writeFileSync(P, JSON.stringify(c, null, 1))
console.log('retired BX702-003 into BX541-035; sources on the kept row:', kept.sources.length)
