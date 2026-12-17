// BX541 (2026-12-17): the previous verdict batch, converted to corpus rows — 213 rows (8 YES, 205 NO)
// that were ruled on 16 December and had been sitting in a CSV outside the corpus ever since.
//
//   node scripts/apply-brand-patch-bx541.mjs
//   node scripts/generate-brand-reference.mjs --corpus docs/data/boycott-corpus-2026-12-06.json
//
// A row whose brand already has a row in the corpus is not added. Two rows for one brand is how a shopper
// sees one brand answered two ways, and this batch has both kinds of collision: three brands that the
// corpus already answers the same way, and two where the newer BX601 verdict disagrees with this batch.
// Every skipped row is printed with both verdicts, so the difference is a named list and not a count.
//
// The alias step is idempotent too: it takes docs/data/boycott-aliases-BX601.json and adds any token the
// corpus does not already route, refusing a token that would reach two rows.
import fs from 'node:fs'

const corpusPath = 'docs/data/boycott-corpus-2026-12-06.json'
const patchPath = 'docs/data/boycott-patch-BX541-previous.json'
const aliasPath = 'docs/data/boycott-aliases-BX601.json'

// Mirrors nameKey() in scripts/generate-brand-reference.mjs.
function nameKey(value) {
  let s = String(value == null ? '' : value)
  s = s.replace(/\s*\/\s*.*$/, '')
  s = s.replace(/\s*\(.*?\)/g, '')
  s = s.replace(/^\s*egyptian\s+/i, '')
  s = s.replace(/\s+egypt\s*$/i, '')
  const orig = s
  const ascii = s.normalize('NFKD').replace(/[^\x00-\x7F]/g, '')
  const key = ascii.toLowerCase().replace(/[^a-z0-9]/g, '')
  if (key) return key
  let f = orig.normalize('NFKD').replace(/\p{M}+/gu, '')
  f = f.replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').toLowerCase()
  return f.replace(/[^\p{L}\p{N}]/gu, '')
}

const corpus = JSON.parse(fs.readFileSync(corpusPath, 'utf8'))
const patch = JSON.parse(fs.readFileSync(patchPath, 'utf8'))
const rows = corpus.rows
const byId = new Map(rows.map((r) => [r.id, r]))

const already = patch.rows.filter((r) => byId.has(r.id))
if (already.length === patch.rows.length) {
  console.log('already applied: every BX541 id is in the corpus; rows untouched')
} else {
  const keyOwner = new Map()
  for (const row of rows) {
    keyOwner.set(nameKey(row.name), row)
    for (const alias of row.aliases || []) if (!keyOwner.has(nameKey(alias))) keyOwner.set(nameKey(alias), row)
  }
  const added = []
  const skipped = []
  for (const row of patch.rows) {
    if (byId.has(row.id)) { skipped.push([row, 'id already in the corpus']); continue }
    const owner = keyOwner.get(nameKey(row.name))
    if (owner) {
      const clash = owner.bo === row.bo ? 'same verdict, already answered' : `OPPOSITE verdict: corpus says ${owner.bo}, this batch says ${row.bo}`
      skipped.push([row, `${owner.id} «${owner.name}» — ${clash}`])
      continue
    }
    rows.push(row)
    byId.set(row.id, row)
    keyOwner.set(nameKey(row.name), row)
    added.push(row)
  }
  fs.writeFileSync(corpusPath, JSON.stringify(corpus, null, 1))
  console.log('rows added      :', added.length, '| corpus rows now:', rows.length)
  console.log('verdicts added  :', added.filter((r) => r.bo === 'yes').length, 'yes ·', added.filter((r) => r.bo === 'no').length, 'no')
  console.log('rows skipped    :', skipped.length)
  for (const [row, why] of skipped) console.log(`  skipped ${row.id} «${row.name}» (${row.bo}) — ${why}`)
}

// Aliases: the batch's own file, plus any token the earlier merge did not have.
const aliases = JSON.parse(fs.readFileSync(aliasPath, 'utf8')).aliases
const liveRows = JSON.parse(fs.readFileSync(corpusPath, 'utf8')).rows
const liveById = new Map(liveRows.map((r) => [r.id, r]))
const tokenOwner = new Map()
for (const row of liveRows) {
  tokenOwner.set(nameKey(row.name), row)
  for (const alias of row.aliases || []) if (!tokenOwner.has(nameKey(alias))) tokenOwner.set(nameKey(alias), row)
}
const addedAliases = []
const refusedAliases = []
for (const alias of aliases) {
  const target = alias.target_row.startsWith('NEW:')
    ? liveRows.find((r) => nameKey(r.name) === nameKey(alias.target_row.slice(4)))
    : liveById.get(alias.target_row)
  if (!target) { refusedAliases.push(`${alias.token} — target ${alias.target_row} is not in the corpus`); continue }
  const owner = tokenOwner.get(nameKey(alias.token))
  if (owner && owner.id !== target.id) { refusedAliases.push(`${alias.token} → ${target.id} — the word already reaches ${owner.id}`); continue }
  target.aliases = target.aliases || []
  if (target.aliases.some((a) => nameKey(a) === nameKey(alias.token))) continue
  target.aliases.push(alias.token)
  tokenOwner.set(nameKey(alias.token), target)
  addedAliases.push(`${alias.token} → ${target.id}`)
}
if (addedAliases.length) fs.writeFileSync(corpusPath, JSON.stringify(JSON.parse(fs.readFileSync(corpusPath, 'utf8')), null, 1))
console.log('aliases added   :', addedAliases.length)
for (const line of addedAliases) console.log('  +', line)
console.log('aliases refused :', refusedAliases.length)
for (const line of refusedAliases) console.log('  refused:', line)
