import fs from 'fs'
const root = process.argv[2]
const c = JSON.parse(fs.readFileSync(root + '/docs/data/boycott-corpus-2026-12-06.json', 'utf8'))
const rows = c.rows
const ruled = rows.filter((r) => r.bo === 'yes' || r.bo === 'no')
const isUrl = (s) => typeof s === 'string' && /^https?:\/\/[^\s]+\.[^\s]+/i.test(s.trim())
const bad = []
for (const r of ruled) {
  const list = Array.isArray(r.sources) ? r.sources : r.source ? [r.source] : []
  const cleaned = list.filter((s) => typeof s === 'string' && s.trim())
  if (!cleaned.length) { bad.push({ id: r.id, name: r.name, why: 'no source at all' }); continue }
  const notUrl = cleaned.filter((s) => !isUrl(s))
  if (notUrl.length) bad.push({ id: r.id, name: r.name, why: 'not a URL: ' + notUrl.map((s) => s.slice(0, 60)).join(' | ') })
}
console.log('corpus rows total          :', rows.length)
console.log('(a) rows with a verdict    :', ruled.length, '(yes', ruled.filter((r) => r.bo === 'yes').length, '· no', ruled.filter((r) => r.bo === 'no').length, ')')
console.log('(b) empty or non-URL source:', bad.length)
for (const b of bad.slice(0, 10)) console.log('   ', b.id, '|', b.name, '|', b.why)
const ref = fs.readFileSync(root + '/src/data/boycottBrandReference.js', 'utf8')
const refRows = (ref.match(/\n {2}\{\n/g) || []).length
console.log('--- generated reference rows:', refRows)
const badRef = []
for (const m of ref.matchAll(/id: '([^']+)',\n(?:.*\n)*? {4}source: (null|'[^']*'|"[^"]*")/g)) {
  const id = m[1]
  const raw = m[2]
  const value = raw === 'null' ? '' : raw.slice(1, -1)
  if (!isUrl(value)) badRef.push({ id, value: value.slice(0, 60) })
}
console.log('generated rows whose source is empty or not a URL:', badRef.length)
for (const b of badRef.slice(0, 10)) console.log('   ', b.id, '|', b.value || '(empty)')
