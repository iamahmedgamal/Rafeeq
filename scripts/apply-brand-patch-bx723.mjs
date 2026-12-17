// BX723 (2026-12-17): the 17 December 2026 second pass — 15 brand verdicts (all NO) and 2 access aliases
// tokens, handed over as docs/data/boycott-patch-BX723.json and docs/data/boycott-aliases-BX723.json.
//
// The corpus is the only source of a brand row, so this batch lands in the corpus and nowhere else. The
// two generated files (src/data/boycottBrandReference.js, src/data/brandAliases.js) are rebuilt from the
// corpus by scripts/generate-brand-reference.mjs and are never edited by hand.
//
//   node scripts/apply-brand-patch-bx723.mjs
//   node scripts/generate-brand-reference.mjs --corpus docs/data/boycott-corpus-2026-12-06.json
//
// The script is idempotent: a second run finds every patch id already in the corpus and writes nothing.
// It refuses rather than guesses when a patch id is already taken, when a patch name already exists in the
// corpus under another id, or when an alias target cannot be resolved. A corpus holding two rows for one
// brand is how two opposite verdicts for the same name reach a shopper.
import fs from 'node:fs'

const corpusPath = 'docs/data/boycott-corpus-2026-12-06.json'
const patchPath = 'docs/data/boycott-patch-BX723.json'
const aliasPath = 'docs/data/boycott-aliases-BX723.json'

// Mirrors nameKey() in scripts/generate-brand-reference.mjs: the fold every corpus name comparison uses.
// Keep the two in step; a key computed differently here would wave through a duplicate the generator sees.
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
const aliases = JSON.parse(fs.readFileSync(aliasPath, 'utf8'))
const rows = corpus.rows
const byId = new Map(rows.map((r) => [r.id, r]))

const patchIds = patch.rows.map((r) => r.id)
const already = patchIds.filter((id) => byId.has(id))
if (already.length === patchIds.length) {
  console.log('already applied: all', patchIds.length, 'BX723 ids are in the corpus; nothing written')
  process.exit(0)
}
if (already.length) throw new Error('partially applied: these ids are already in the corpus: ' + already.join(', '))

// A brand already in the corpus under another id is a duplicate, not an addition: the two rows would
// answer the same name with two verdicts and the app has no way to choose between them.
const keyOwner = new Map()
for (const row of rows) {
  keyOwner.set(nameKey(row.name), row.id)
  for (const alias of row.aliases || []) if (!keyOwner.has(nameKey(alias))) keyOwner.set(nameKey(alias), row.id)
}
const clashes = []
for (const row of patch.rows) {
  const owner = keyOwner.get(nameKey(row.name))
  if (owner) clashes.push(`${row.id} «${row.name}» already lives at ${owner}`)
}
if (clashes.length) throw new Error('refusing to add a second row for a brand:\n  ' + clashes.join('\n  '))

for (const row of patch.rows) {
  rows.push(row)
  byId.set(row.id, row)
  keyOwner.set(nameKey(row.name), row.id)
}

// An alias only reaches a shopper through the row that owns it. The patch names its target either by row
// id or as NEW:<name> for a row this batch adds.
const resolveTarget = (target) => {
  if (target.startsWith('NEW:')) {
    const wanted = nameKey(target.slice(4))
    const row = patch.rows.find((r) => nameKey(r.name) === wanted)
    if (!row) throw new Error('alias target names a row this batch does not add: ' + target)
    return row
  }
  const row = byId.get(target)
  if (!row) throw new Error('alias target is not in the corpus: ' + target)
  return row
}
const addedAliases = []
const skippedAliases = []
for (const alias of aliases.aliases) {
  const target = resolveTarget(alias.target_row)
  const owner = keyOwner.get(nameKey(alias.token))
  if (owner && owner !== target.id) {
    // The token already reaches a different row. Adding it here would make two brands claim one word,
    // which the app refuses at lookup time, so the token stays where it already is.
    skippedAliases.push(`${alias.token} → ${target.id} skipped, already reaches ${owner}`)
    continue
  }
  target.aliases = target.aliases || []
  if (target.aliases.some((a) => nameKey(a) === nameKey(alias.token))) {
    skippedAliases.push(`${alias.token} → ${target.id} skipped, already on the row`)
    continue
  }
  target.aliases.push(alias.token)
  keyOwner.set(nameKey(alias.token), target.id)
  addedAliases.push(`${alias.token} → ${target.id}`)
}

fs.writeFileSync(corpusPath, JSON.stringify(corpus, null, 1))
console.log('rows added      :', patch.rows.length, '| corpus rows now:', rows.length)
console.log('verdicts        :', patch.rows.filter((r) => r.bo === 'yes').length, 'yes ·', patch.rows.filter((r) => r.bo === 'no').length, 'no')
console.log('aliases added   :', addedAliases.length)
for (const line of skippedAliases) console.log('  skipped:', line)
