import fs from 'fs'
const P = '/tmp/main-check/docs/data/boycott-corpus-2026-12-06.json'
const c = JSON.parse(fs.readFileSync(P, 'utf8'))
const swap = [
  ['BX541-218', 'http://www.badawygroup.net/', 'https://www.badawygroup.net/'],
  ['BX541-068', 'http://expoegypt.gov.eg/', 'https://expoegypt.gov.eg/'],
]
for (const [id, from, to] of swap) {
  const row = c.rows.find((r) => r.id === id)
  const at = (row.sources || []).findIndex((s) => s.startsWith(from))
  if (at < 0) { console.log('not found on', id, from); continue }
  row.sources[at] = row.sources[at].replace(from, to)
  row.note = (row.note || '') + ` Source scheme fixed 2026-12-17 (BX703): the page answers over https (read live), so the sources page prints the link instead of saying the host serves no TLS.`
  console.log(id, '->', row.sources[at])
}
fs.writeFileSync(P, JSON.stringify(c, null, 1))
