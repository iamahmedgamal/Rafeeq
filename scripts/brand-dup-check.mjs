// Is this catalogue token already a brand in the corpus, under a spelling the guard would not catch?
//
// The duplicate guard compares folded names, so «Dacco bello» and «Daco Bello» pass as two brands and
// the batch ships two rows for one company. This check is the pass before that: for each candidate it
// prints the corpus rows whose name, display or aliases are close — same folded key, a prefix, a
// substring, or a small edit distance — so the caller can decide alias, retirement or a real row.
//
//   node scripts/brand-dup-check.mjs "Dacco bello" "Iliaa" ...
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const corpus = JSON.parse(fs.readFileSync(path.join(root, 'docs/data/boycott-corpus-2026-12-06.json'), 'utf8'))
const fold = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9\u0600-\u06FF]+/g, '')
function lev(a, b) {
  if (a === b) return 0
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    prev = cur
  }
  return prev[b.length]
}
const index = []
for (const row of corpus.rows) {
  if (String(row.action || '').toLowerCase() === 'retire') continue
  for (const value of [row.name, row.display, ...(row.aliases || [])]) {
    if (value) index.push({ key: fold(value), value, row })
  }
}
const candidates = process.argv.slice(2)
for (const candidate of candidates) {
  const k = fold(candidate)
  const hits = []
  for (const entry of index) {
    if (!entry.key) continue
    let why = ''
    if (entry.key === k) why = 'same key'
    else if (k.length >= 4 && entry.key.length >= 4 && (entry.key.startsWith(k) || k.startsWith(entry.key))) why = 'prefix'
    else if (k.length >= 5 && entry.key.length >= 5 && (entry.key.includes(k) || k.includes(entry.key))) why = 'contains'
    else if (lev(k, entry.key) / Math.max(k.length, entry.key.length) <= 0.2) why = 'edit'
    if (why) hits.push({ why, value: entry.value, id: entry.row.id, bo: entry.row.bo, tier: entry.row.tier })
  }
  hits.sort((a, b) => a.why.localeCompare(b.why))
  console.log('==', candidate, hits.length ? '' : '-> no near match in the corpus')
  for (const hit of hits.slice(0, 6)) console.log('   ', hit.why.padEnd(9), hit.id.padEnd(12), String(hit.value).slice(0, 45).padEnd(46), hit.bo, hit.tier)
}
