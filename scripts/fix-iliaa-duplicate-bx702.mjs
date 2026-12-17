import fs from 'fs'
const P = '/tmp/main-check/docs/data/boycott-corpus-2026-12-06.json'
const c = JSON.parse(fs.readFileSync(P, 'utf8'))
const mine = c.rows.find((r) => r.id === 'BX702-004')
const kept = c.rows.find((r) => r.id === 'BX424-004')
mine.action = 'retire'
mine.retired_into = 'BX424-004'
mine.note = `RETIRED, duplicate: BX424-004 answers Iliada (olive oil, Greece) with the same verdict (no) and the same source, Agrovim's own ILIADA page. The catalogue token is spelled «Iliaa»; the retirement moves that spelling onto BX424-004 so the token resolves there.`
kept.note = (kept.note || '') + ' 2026-12-17 (BX702): the catalogue spelling «Iliaa» resolves here; no verdict or source change.'
fs.writeFileSync(P, JSON.stringify(c, null, 1))
console.log('retired BX702-004 into BX424-004')
