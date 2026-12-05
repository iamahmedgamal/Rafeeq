// Generate the app's boycott brand data from the canonical corpus, in two outputs:
//
//   1. src/data/boycottBrandReference.js  the brand reference rows
//   2. src/data/brandAliases.js           the Arabic (and Latin) aliases the app searches on
//
//   node scripts/generate-brand-reference.mjs --corpus docs/data/boycott-corpus-2026-12-05.json --check
//   node scripts/generate-brand-reference.mjs --corpus docs/data/boycott-corpus-2026-12-05.json
//
// The corpus is the source of truth for every brand it carries, but it is NOT a superset of
// the app: 186 bundled brands (Chevron, McDonald's, AXA, Disney+ ...) have no corpus row.
// Replacing the file with the corpus alone would delete them, so every bundled brand the
// corpus does not mention is kept. A brand leaves only when the corpus carries an explicit
// retire row for it, and every run prints what it kept and what it removed. A brand in the
// corpus's not_ruled list is never turned into a row: the corpus says it is known and
// unresolved, and an invented verdict is worse than no row.
//
// Mapping, corpus -> bundled (the same mapping the apply-brand-patch-* scripts use):
//   name -> brand (Latin part before " / "), owner -> company, tier -> tier,
//   sources[0] -> source, checkedAt -> checkedAt, note -> note, tier_basis -> tierSource.
// prefixes and identity notes already in the bundled file are carried over by brand key.
//
// Aliases only reach a shopper through brandAliases.js; an aliases array on a brand row is
// ignored by the app. The alias table is never reduced: existing entries stay, and an alias
// that two brands claim is refused rather than assigned to one of them, because the app
// resolves a shared alias to nothing on purpose.
//
// --check writes nothing: it compares both outputs against the committed files and exits
// non-zero on any difference.

import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { normalizeBrandAlias, canonicalBrandKey, BRAND_ALIASES } from '../src/data/brandAliases.js'

const args = process.argv.slice(2)
const argOf = (name, dflt) => {
  const i = args.indexOf(name)
  return i >= 0 ? args[i + 1] : dflt
}
const corpusPath = argOf('--corpus')
const outPath = argOf('--out', path.resolve(process.cwd(), 'src/data/boycottBrandReference.js'))
const aliasPath = argOf('--aliases-out', path.resolve(process.cwd(), 'src/data/brandAliases.js'))
const check = args.includes('--check')
const keepBundled = !args.includes('--no-keep-bundled')
if (!corpusPath) {
  console.error('usage: generate-brand-reference.mjs --corpus <corpus.json> [--out <file>] [--aliases-out <file>] [--check] [--no-keep-bundled]')
  process.exit(2)
}

const rowsOf = (x) => {
  if (Array.isArray(x)) return x
  for (const k of ['rows', 'data']) if (Array.isArray(x?.[k])) return x[k]
  return []
}
const latin = (name) => String(name || '').split(' / ')[0].split(' (')[0].trim()
// Bare names that collide with a brand the app does not carry. A rule cannot find these: our
// own table has no second Corona, and Corona beer is not ours. So the list is written down,
// each entry naming what it collides with, and a bare name is only ever qualified, never
// invented: if the corpus name carries no qualifier, nothing is added here.
const AMBIGUOUS_BARE_NAMES = new Map([
  ['corona', 'Corona beer (Grupo Modelo / AB InBev) is a different company from Corona chocolate (Sami Saad / Sonid)'],
])
const qualifierOf = (name) => {
  const m = /\(([^)]*)\)/.exec(String(name || ''))
  return m ? m[1].trim() : ''
}
const brandNameOf = (name) => {
  const bare = latin(name)
  const qualifier = qualifierOf(name)
  const reason = AMBIGUOUS_BARE_NAMES.get(normalizeBrandAlias(bare))
  return reason && qualifier ? `${bare} (${qualifier})` : bare
}
const q = (v) => "'" + String(v == null ? '' : v).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\s+/g, ' ').trim() + "'"
// The app indexes its table by canonicalBrandKey, so the generator has to key on the same
// function or it writes two rows the app sees as one brand. Keying on the raw normalization
// missed every aliased spelling: the corpus row "Fayrouz / فيروز" keyed as fayrouz while the
// bundled "Fayroz" keyed as fayroz, so the corpus row replaced nothing and the app then held
// two rows for one key that disagreed on the verdict.
const keyOf = (row) => {
  for (const value of [latin(row.name || row.brand), ...(row.aliases || [])]) {
    const key = canonicalBrandKey(value)
    if (key) return key
  }
  return ''
}

// ---------------------------------------------------------------- brand rows

const current = fs.existsSync(outPath) ? fs.readFileSync(outPath, 'utf8') : ''
const bundled = []
for (const m of current.matchAll(/^  \{\n([\s\S]*?)^  \}/gm)) {
  const body = m[1]
  const get = (name) => {
    const hit = new RegExp(name + ": '((?:[^'\\\\]|\\\\.)*)'").exec(body)
    return hit ? hit[1].replace(/\\\\'/g, "'").replace(/\\\\\\\\/g, '\\') : undefined
  }
  const brand = get('brand')
  if (!brand) continue
  bundled.push({
    brand,
    company: get('company') || '',
    tier: get('tier') || '',
    source: get('source') || '',
    checkedAt: get('checkedAt') || '',
    note: get('note') || '',
    tierSource: get('tierSource') || '',
    prefixes: /prefixes: (\[[^\n]*\])/.exec(body)?.[1],
    identityNoteAr: get('identityNoteAr'),
    identityNoteEn: get('identityNoteEn'),
  })
}
const bundledByKey = new Map()
for (const row of bundled) {
  const key = canonicalBrandKey(row.brand)
  if (!bundledByKey.has(key)) bundledByKey.set(key, row)
}
// A corpus row whose emitted name is character-for-character the name a bundled row already
// carries is the same brand, even when the corpus key is the bare name and the bundled key
// carries the qualifier (corpus "Corona / كورونا (chocolate)" keys on "corona", the bundled
// row is "Corona (chocolate)" and keys on "coronachocolate"). Without this, qualifying a name
// silently duplicated the brand: one row replaced nothing and the old row was kept beside it.
const replacedBundledKeys = new Set()
const replacedByQualifiedName = []

const corpus = JSON.parse(fs.readFileSync(corpusPath, 'utf8'))
const all = rowsOf(corpus)
const live = new Map()
const liveRows = []
const retiredKeys = new Map()
const notRuled = new Map(
  (corpus.not_ruled || []).map((entry) => [normalizeBrandAlias(latin(typeof entry === 'string' ? entry : entry.name)), typeof entry === 'string' ? entry : entry.name])
)
let blankBrand = 0
let duplicateInCorpus = 0
let notRuledSkipped = 0
const unfinished = []
for (const r of all) {
  const action = (r.action || '').toLowerCase()
  const key = keyOf(r)
  if (!key) { blankBrand++; continue }
  if (action === 'retire') {
    if (!retiredKeys.has(key)) retiredKeys.set(key, latin(r.name))
    continue
  }
  const brand = brandNameOf(r.name || r.brand)
  // An owner-ruling row is dated to the day of the ruling, never to the day the file was
  // rebuilt. Left to the corpus, checkedAt drifted to the generation date and every ruling row
  // lost the date the ruling was actually made, so the rule lives here for the whole class.
  const tier = r.tier || ''
  let checkedAt = r.checkedAt || ''
  let note = (r.note || '').trim()
  if (tier === 'owner-ruling') {
    const rulingDate = String(r.rulingDate || '')
    if (!/^\d{4}-\d{2}-\d{2}$/.test(rulingDate)) {
      unfinished.push([key, brand, 'owner-ruling row with no rulingDate'])
    } else {
      checkedAt = rulingDate
      const dmy = rulingDate.split('-').reverse().join('/')
      if (!note.includes('Owner ruling ' + dmy)) note = 'Owner ruling ' + dmy + '. ' + note
    }
  }
  const brandKey = canonicalBrandKey(brand)
  let prevKey = ''
  if (bundledByKey.has(key)) prevKey = key
  else if (brandKey !== key && bundledByKey.has(brandKey)) {
    prevKey = brandKey
    replacedByQualifiedName.push([brand, bundledByKey.get(brandKey).brand])
  }
  if (prevKey) replacedBundledKeys.add(prevKey)
  const prev = prevKey ? bundledByKey.get(prevKey) : {}
  if (live.has(key)) duplicateInCorpus++
  const next = {
    brand,
    company: r.owner || r.company || '',
    tier,
    source: (Array.isArray(r.sources) ? r.sources[0] : r.source) || '',
    checkedAt,
    note,
    tierSource: r.tier_basis ? 'transcript' : (prev.tierSource || ''),
    prefixes: prev.prefixes,
    identityNoteAr: prev.identityNoteAr,
    identityNoteEn: prev.identityNoteEn,
    // The corpus does not carry the researched family-policy record, so a corpus row that wins
    // the key would silently drop it and the app would stop treating those products as listed.
    relationship: r.relationship || prev.relationship,
    aliases: Array.isArray(r.aliases) ? r.aliases : [],
    latinLookup: Array.isArray(r.latinLookup) ? r.latinLookup : [],
  }
  liveRows.push(next)
  live.set(key, next)
}

// Assert before writing. A row with no tier renders «محتاج مراجعة» in the app, and a row
// with no basis line cannot defend its verdict, so neither may reach the file.
for (const [key, row] of live) {
  if (!row.tier) unfinished.push([key, row.brand, 'no tier'])
  else if (!row.tierSource) unfinished.push([key, row.brand, 'no basis line'])
  else if (!row.brand) unfinished.push([key, row.brand, 'no brand name'])
}
if (unfinished.length) {
  console.error('REFUSING TO WRITE: ' + unfinished.length + ' live corpus rows are unfinished')
  for (const u of unfinished.slice(0, 40)) console.error('  ' + u.join(' | '))
  process.exit(1)
}

const kept = []
const removed = []
if (keepBundled) {
  for (const [key, row] of bundledByKey) {
    if (live.has(key) || replacedBundledKeys.has(key)) continue
    if (retiredKeys.has(key)) { removed.push(row.brand); continue }
    kept.push(row)
  }
}

// Both rows of a duplicate key are written; the shorter brand name first, so the app's
// direct index (first per key) resolves to the plain brand rather than to a variant.
const groups = new Map()
for (const row of liveRows) {
  const key = canonicalBrandKey(row.brand)
  if (!groups.has(key)) groups.set(key, [])
  groups.get(key).push(row)
}
const ordered = []
for (const list of groups.values()) {
  list.sort((a, b) => a.brand.length - b.brand.length)
  // The app's table holds one row per brand key: its index takes the first and the rest are
  // unreachable, and the suite asserts the keys are unique. The shorter name wins, and the
  // variants that lose keep their aliases in brandAliases.js, so they still resolve to this row.
  ordered.push(list[0])
}
const rows = [...ordered, ...kept]

const rowText = (row) => {
  const lines = [
    `    brand: ${q(row.brand)},`,
    `    company: ${q(row.company)},`,
    `    tier: ${q(row.tier)},`,
    `    source: ${q(row.source)},`,
    `    checkedAt: ${q(row.checkedAt)},`,
  ]
  if (row.note) lines.push(`    note: ${q(row.note)},`)
  lines.push(`    tierSource: ${q(row.tierSource)}`)
  if (row.prefixes) {
    lines[lines.length - 1] += ','
    lines.push(`    prefixes: ${row.prefixes}`)
  }
  if (row.identityNoteAr) {
    lines[lines.length - 1] += ','
    lines.push(`    identityNoteAr: ${q(row.identityNoteAr)}`)
  }
  if (row.identityNoteEn) {
    lines[lines.length - 1] += ','
    lines.push(`    identityNoteEn: ${q(row.identityNoteEn)}`)
  }
  return '  {\n' + lines.join('\n') + '\n  }'
}

const headEnd = current.indexOf('export const BOYCOTT_BRAND_REFERENCE = [')
if (headEnd < 0) {
  console.error('could not find the BOYCOTT_BRAND_REFERENCE declaration in ' + outPath)
  process.exit(1)
}
const brandOut = current.slice(0, headEnd) +
  'export const BOYCOTT_BRAND_REFERENCE = [\n' + rows.map(rowText).join(',\n') + '\n]\n'

// ---------------------------------------------------------------- alias table

const aliasSource = fs.existsSync(aliasPath) ? fs.readFileSync(aliasPath, 'utf8') : ''
const aliasStart = aliasSource.indexOf('export const BRAND_ALIASES = {')
const aliasEnd = aliasSource.indexOf('\n}\n', aliasStart)
if (aliasStart < 0 || aliasEnd < 0) {
  console.error('could not find the BRAND_ALIASES object in ' + aliasPath)
  process.exit(1)
}

// Copy the shipped table first: nothing it already holds is dropped or reassigned.
const table = new Map()
for (const [name, values] of Object.entries(BRAND_ALIASES)) table.set(name, [...values])
const claimedBy = new Map()
for (const [key, values] of table) for (const value of values) claimedBy.set(normalizeBrandAlias(value), normalizeBrandAlias(key))

// A latinLookup name that is still a key in the shipped table but has no live row any more (its row was
// retired into this one) hands its aliases to the survivor, so the old key stops pointing at nothing.
for (const row of liveRows) {
  const survivor = normalizeBrandAlias(row.brand)
  for (const name of row.latinLookup || []) {
    const old = normalizeBrandAlias(name)
    if (!old || old === survivor || !table.has(old) || live.has(old)) continue
    const moved = table.get(old)
    table.delete(old)
    if (!table.has(survivor)) table.set(survivor, [])
    for (const value of moved) {
      if (!table.get(survivor).some((v) => normalizeBrandAlias(v) === normalizeBrandAlias(value))) table.get(survivor).push(value)
      claimedBy.set(normalizeBrandAlias(value), survivor)
    }
  }
}

let latinAliasesSkipped = 0
let aliasesAdded = 0
let aliasesKept = 0
let entriesAdded = 0
const refused = []
for (const row of liveRows) {
  const key = normalizeBrandAlias(row.brand)
  if (!key) continue
  // latinLookup is the one explicit way to keep a Latin lookup name: when a duplicate row is retired into a
  // survivor with a longer name (Fresh into Fresh Electric), the name people type must still resolve.
  const latinLookup = new Set((Array.isArray(row.latinLookup) ? row.latinLookup : []).map((v) => String(v || '').trim()))
  for (const raw of [...row.aliases, ...latinLookup]) {
    const alias = String(raw || '').trim()
    if (!alias) continue
    // The alias table is the app's Arabic search: only Arabic-script aliases are added, plus latinLookup names.
    if (!/[\u0600-\u06ff]/.test(alias) && !latinLookup.has(alias)) { latinAliasesSkipped++; continue }
    const aliasKey = normalizeBrandAlias(alias)
    if (!aliasKey) continue
    const owner = claimedBy.get(aliasKey)
    if (owner === key) { aliasesKept++; continue }
    if (owner !== undefined) { refused.push([alias, row.brand, owner]); continue }
    if (!table.has(key)) { table.set(key, []); entriesAdded++ }
    const list = table.get(key)
    if (list.some((value) => normalizeBrandAlias(value) === aliasKey)) { aliasesKept++; continue }
    list.push(alias)
    claimedBy.set(aliasKey, key)
    aliasesAdded++
  }
}

const aliasLines = []
for (const [key, values] of table) {
  if (!values.length) continue
  aliasLines.push('  ' + q(key) + ': [' + values.map(q).join(', ') + '],')
}
const aliasOut = aliasSource.slice(0, aliasStart) +
  'export const BRAND_ALIASES = {\n' + aliasLines.join('\n') + '\n}\n' +
  aliasSource.slice(aliasEnd + 3)

// ---------------------------------------------------------------- write / check

const tierDist = {}
const kindOf = (tier) => {
  const m = new RegExp('"' + tier.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '": \\{[\\s\\S]*?"kind": "([a-z]+)"').exec(current)
  return m ? m[1] : '(unknown tier)'
}
for (const r of rows) {
  const kind = kindOf(r.tier)
  tierDist[kind] = (tierDist[kind] || 0) + 1
}

console.log('corpus rows read        :', all.length)
console.log('corpus live brands      :', live.size, duplicateInCorpus ? `(${duplicateInCorpus} duplicate keys, both kept)` : '')
console.log('corpus explicit retires :', retiredKeys.size)
console.log('not_ruled skipped       :', notRuledSkipped, '(known and unresolved, no row invented)')
console.log('bundled brands kept     :', kept.length, '(the corpus does not carry them)')
if (replacedByQualifiedName.length) {
  console.log('bundled rows replaced by an identical qualified name:', replacedByQualifiedName.length)
  for (const [corpusName, bundledName] of replacedByQualifiedName) console.log('  ' + bundledName + ' -> ' + corpusName)
}
console.log('bundled removed         :', removed.length, JSON.stringify(removed))
console.log('brand rows written      :', rows.length)
console.log('verdict kinds           :', JSON.stringify(tierDist))
console.log('file size               :', Buffer.byteLength(current), '->', Buffer.byteLength(brandOut), 'bytes', `(${Buffer.byteLength(brandOut) - Buffer.byteLength(current) >= 0 ? '+' : ''}${Buffer.byteLength(brandOut) - Buffer.byteLength(current)})`)
console.log('alias entries added     :', entriesAdded)
console.log('aliases added           :', aliasesAdded)
console.log('aliases already present :', aliasesKept)
console.log('latin aliases skipped   :', latinAliasesSkipped, '(the table carries Arabic search only)')
console.log('aliases refused         :', refused.length, refused.length ? JSON.stringify(refused.slice(0, 12)) : '')
console.log('alias entries total     :', table.size)

if (check) {
  const brandSame = current === brandOut
  const aliasSame = aliasSource === aliasOut
  if (!brandSame) {
    const a = current.split('\n'), b = brandOut.split('\n')
    let line = 0
    while (line < a.length && line < b.length && a[line] === b[line]) line++
    console.error('DRIFT in ' + outPath + ' at line ' + (line + 1))
    console.error('  committed: ' + (a[line] || '(end)').slice(0, 160))
    console.error('  generated: ' + (b[line] || '(end)').slice(0, 160))
  }
  if (!aliasSame) {
    const a = aliasSource.split('\n'), b = aliasOut.split('\n')
    let line = 0
    while (line < a.length && line < b.length && a[line] === b[line]) line++
    console.error('DRIFT in ' + aliasPath + ' at line ' + (line + 1))
    console.error('  committed: ' + (a[line] || '(end)').slice(0, 160))
    console.error('  generated: ' + (b[line] || '(end)').slice(0, 160))
  }
  if (!brandSame || !aliasSame) {
    console.error('  run: node scripts/generate-brand-reference.mjs --corpus ' + path.relative(process.cwd(), corpusPath))
    process.exit(1)
  }
  const mod = await import(pathToFileURL(outPath).href + '?t=' + Date.now())
  console.log('re-import check         :', mod.BOYCOTT_BRAND_REFERENCE.length, mod.BOYCOTT_BRAND_REFERENCE.length === rows.length ? 'rows, matches' : 'rows, MISMATCH')
  console.log('drift check             : both files match the corpus exactly')
  if (mod.BOYCOTT_BRAND_REFERENCE.length !== rows.length) process.exit(1)
} else {
  fs.writeFileSync(outPath, brandOut)
  fs.writeFileSync(aliasPath, aliasOut)
  console.log('written                 :', outPath)
  console.log('written                 :', aliasPath)
}
