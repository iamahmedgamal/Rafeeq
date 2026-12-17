// Generate the app's boycott brand data from the canonical corpus, in two outputs:
//
//   1. src/data/boycottBrandReference.js  the brand reference rows
//   2. src/data/brandAliases.js           the Arabic (and Latin) aliases the app searches on
//
//   node scripts/generate-brand-reference.mjs --corpus docs/data/boycott-corpus-2026-12-06.json --check
//   node scripts/generate-brand-reference.mjs --corpus docs/data/boycott-corpus-2026-12-06.json
//
// The corpus is the only source of a row. There is no previous table to merge into: every display
// name, prefix, identity note, tier source and card line a row carries is a corpus field, so the
// generator cannot drift towards whatever the last output happened to say. Four inputs, all in the
// repo: the corpus, docs/data/alias_pins.json, scripts/templates/ (the tier vocabulary and the two
// file scaffolds) and this script.
//
// Mapping, corpus -> bundled:
//   app_brand / display -> brand, owner -> company, tier -> tier, sources -> source (see pickSource),
//   checkedAt -> checkedAt, note -> note, tierSource -> tierSource, prefixes / identityNoteAr /
//   identityNoteEn / card_line / card_line_ar -> the fields of the same name, and the ownership chain
//   from the corpus policy_relationships list.
//
// Aliases only reach a shopper through brandAliases.js; an aliases array on a brand row is ignored
// by the app. An alias two brands claim is refused by the app's own index rather than assigned to
// one of them, and a pinned alias belongs to the one brand the pin names.
//
// --check writes nothing: it compares both outputs against the committed files and exits non-zero
// on any difference, which is what the prebuild runs.

import fs from 'node:fs'
import path from 'node:path'

const args = process.argv.slice(2)
const argOf = (name, dflt) => {
  const i = args.indexOf(name)
  return i >= 0 ? args[i + 1] : dflt
}
const corpusPath = argOf('--corpus')
const outPath = argOf('--out', path.resolve(process.cwd(), 'src/data/boycottBrandReference.js'))
const aliasPath = argOf('--aliases-out', path.resolve(process.cwd(), 'src/data/brandAliases.js'))
const pinsPath = argOf('--pins', path.resolve(process.cwd(), 'docs/data/alias_pins.json'))
const spellingPath = argOf('--spelling', path.resolve(process.cwd(), 'docs/data/brand_alias_spelling.json'))
const templateDir = argOf('--templates', path.resolve(process.cwd(), 'scripts/templates'))
const check = args.includes('--check')
if (!corpusPath) {
  console.error('usage: generate-brand-reference.mjs --corpus <corpus.json> [--out <file>] [--aliases-out <file>] [--pins <file>] [--templates <dir>] [--check]')
  process.exit(2)
}

const read = (p) => fs.readFileSync(p, 'utf8')
const q = (v) => "'" + String(v == null ? '' : v).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n') + "'"
// JSON.parse refuses trailing content, so take the balanced object first and parse that.
const objectAt = (text, start) => {
  let depth = 0
  let inString = false
  let quote = ''
  for (let i = start; i < text.length; i++) {
    const c = text[i]
    if (inString) {
      if (c === '\\') i++
      else if (c === quote) inString = false
      continue
    }
    if (c === '"' || c === "'") { inString = true; quote = c; continue }
    if (c === '{') depth++
    else if (c === '}') {
      depth--
      if (depth === 0) return text.slice(start, i + 1)
    }
  }
  throw new Error('unbalanced object starting at ' + start)
}

// The lane's name_key(), ported: the fold every corpus name comparison uses. A brand name loses its
// "/ Arabic" half and its "(qualifier)", then folds to ASCII; an Arabic-only name keeps its letters
// so a key is never empty.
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

// The app's own aliasKey(), so a generated key can never disagree with the lookup that reads it.
function aliasFold(value) {
  let text = String(value == null ? '' : value).normalize('NFKD').replace(/\+/g, 'plus')
  text = text.replace(/\p{M}+/gu, '')
  text = text.replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  return text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
}

// The brand a row is named after: the Latin half of its corpus name, without the qualifier.
const brandOf = (row) => String(row.name || '').split(' / ')[0].replace(/\s*\(.*?\)\s*$/, '').trim()

// Sourcing rule: a row's own site beats a retailer listing. Take the first source that is not a
// marketplace, a search page or a keyword URL; fall back to the first only when every source is weak.
const MARKET_HOSTS = ['amazon.', 'noon.com', 'jumia.', 'talabat.', 'instashop.', 'carrefouregypt.com', 'spinneys-egypt.com', 'btech.com', 'elmenus.', 'souq.', 'ebay.', 'aliexpress.', 'google.', 'bing.com']
function isWeakSource(url) {
  let parsed
  try { parsed = new URL(url) } catch { return true }
  const host = parsed.hostname.toLowerCase()
  // A registrar record URL carries its company number as q=; that is a record, not a search page.
  if (host.endsWith('data.gov.il')) return false
  const pathQuery = (parsed.pathname + '?' + parsed.search.replace(/^\?/, '')).toLowerCase()
  return MARKET_HOSTS.some((m) => host.includes(m)) || pathQuery.includes('/search') || pathQuery.includes('keyword=') || pathQuery.includes('search?') || pathQuery.includes('/s?') || pathQuery.includes('q=')
}
function pickSource(row) {
  const sources = (Array.isArray(row.sources) ? row.sources : [row.source]).filter(Boolean)
  for (const url of sources) if (!isWeakSource(url)) return url
  return sources[0] || ''
}

// ---------------------------------------------------------------- inputs

const corpus = JSON.parse(read(corpusPath))
const rows = Array.isArray(corpus) ? corpus : (corpus.rows || corpus.data || [])
const live = rows.filter((r) => String(r.action || '').toLowerCase() !== 'retire')
  .slice()
  .sort((a, b) => String(a.id).localeCompare(String(b.id)))
const retired = rows.filter((r) => String(r.action || '').toLowerCase() === 'retire')

// The tier vocabulary is committed once, as a file, and the app's copy is generated from it.
const tierSrc = read(path.join(templateDir, 'boycottTiers.js'))
const tierAt = tierSrc.indexOf('export const BOYCOTT_TIERS = ')
if (tierAt < 0) { console.error('GUARD FAILED: boycottTiers.js carries no BOYCOTT_TIERS export'); process.exit(1) }
const TIERS = JSON.parse(objectAt(tierSrc, tierSrc.indexOf('{', tierAt)))
// A corpus definition may correct a tier's wording, never its class: a changed kind would silently
// move every row on that tier between boycott and clear.
for (const [key, def] of Object.entries(corpus.tier_definitions || {})) {
  if (TIERS[key] && TIERS[key].kind !== def.kind) {
    console.error(`GUARD FAILED: tier ${key} kind would change from ${TIERS[key].kind} to ${def.kind}`)
    process.exit(1)
  }
  TIERS[key] = { ...(TIERS[key] || {}), ...def }
}
const YES_KINDS = new Set(['boycott', 'primary', 'press'])
// A tier name can reach the corpus before the app carries a class and a label for it. Such a name is
// allowed by name and stays classless: it gets no kind, so no row on it can pass as a verdict, and the
// app's own presentation shows it as needs-review until the owner supplies the wording.
const TIERS_PENDING = new Set(['us-brand-owner-licence'])
const badTier = live.filter((r) => r.bo === 'not_ruled'
  ? r.tier !== 'not-ruled' && r.tier !== 'brand-identity'
  : r.tier === 'not-ruled' || (!TIERS[r.tier] ? !TIERS_PENDING.has(r.tier) : YES_KINDS.has(TIERS[r.tier].kind) !== (r.bo === 'yes')))
if (badTier.length) {
  console.error(`GUARD FAILED: ${badTier.length} rows counted as verdicts without a matching verdict tier: ${badTier.slice(0, 20).map((r) => `${r.id} (verdict ${r.bo} on tier ${r.tier})`).join(', ')}`)
  process.exit(1)
}

// The ownership chain is defined once, in the corpus policy_relationships list, and written from
// that one place, so a row rendered straight from the table carries the same record the lookup does.
const relByKey = new Map()
for (const rel of (corpus.policy_relationships || [])) {
  const key = nameKey(rel.brand || '')
  if (key && !relByKey.has(key)) relByKey.set(key, { source: rel.source || '', checkedAt: rel.checkedAt || '' })
}

// A day a person reads is written in words. A note is text a person reads in the brand table, so a day inside one
// is spelled out; the corpus writes its working notes in English, so the words are English. checkedAt stays a machine
// date: it is compared, sorted and formatted at render (arDate), so it is not text.
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const dayWords = (y, m, d) => `${Number(d)} ${MONTHS[Number(m) - 1]} ${y}`
const daysInWords = text => String(text)
  .replace(/(?<![\w-])(\d{4})-(\d{2})-(\d{2})(?![\w-])/g, (m, y, mo, d) => dayWords(y, mo, d))
  .replace(/(?<![\w/])(\d{1,2})\/(\d{1,2})\/(\d{4})(?![\w/])/g, (m, d, mo, y) => dayWords(y, mo, d))

// ---------------------------------------------------------------- brand rows

const disp = new Map()
const blocks = []
for (const r of live) {
  // display is a corpus field, so the generator never needs a previous output to name a brand.
  const brand = r.app_brand || r.display || brandOf(r)
  disp.set(r.id, brand)
  let note = daysInWords(r.note || '')
  let checked = r.checkedAt || ''
  // An owner-ruling row is dated to the day of the ruling, and its note opens with that date, so a
  // row can never claim a ruling it carries no date for.
  if (r.tier === 'owner-ruling') {
    const ruled = String(r.rulingDate || checked || '')
    if (ruled) {
      const [yy, mm, dd] = ruled.split('-')
      const words = dayWords(yy, mm, dd)
      if (!/Owner ruling \d{1,2} [A-Z][a-z]+ \d{4}/.test(note)) note = note ? `Owner ruling ${words}: ${note}` : `Owner ruling ${words}`
      checked = ruled
    }
  }
  const fields = [
    ['brand', q(brand)],
    ['company', q(r.owner || r.company || '')],
    ['tier', q(r.tier)],
    ['source', q(pickSource(r))],
    ['checkedAt', q(checked)],
  ]
  if (note) fields.push(['note', q(note)])
  // An owner ruling always rests on the owner's own words, whatever an older base row said.
  fields.push(['tierSource', q(r.tier === 'owner-ruling' ? 'transcript' : (r.tierSource || 'inferred-from-note'))])
  if (Array.isArray(r.prefixes) && r.prefixes.length) fields.push(['prefixes', '[' + r.prefixes.map(q).join(', ') + ']'])
  // A prefix row says how it was built. The brand page is the source of the brand, never of the number.
  if (r.prefixBasis && r.prefixBasis.counts && Object.keys(r.prefixBasis.counts).length) {
    const counts = Object.entries(r.prefixBasis.counts).map(([k, v]) => `${q(k)}: ${Number(v)}`).join(', ')
    fields.push(['prefixBasis', `{ source: ${q(r.prefixBasis.source || '')}, counts: { ${counts} } }`])
  }
  for (const key of ['identityNoteAr', 'identityNoteEn']) if (r[key]) fields.push([key, q(r[key])])
  // The row's own Arabic factor, when it carries one: the sentence a clear row shows before the tier's
  // general wording, so the reason the verdict turned on reaches the card in the reader's language.
  if (r.factorAr) fields.push(['factorAr', q(r.factorAr)])
  if (r.card_line) fields.push(['cardLine', q(r.card_line)])
  if (r.card_line_ar) fields.push(['cardLineAr', q(r.card_line_ar)])
  const rel = r.relationship || relByKey.get(nameKey(brand)) || relByKey.get(nameKey(r.name || ''))
  if (rel && rel.source) fields.push(['relationship', `{ source: ${q(rel.source)}, checkedAt: ${q(rel.checkedAt || '')} }`])
  const ordered = [['id', q(r.id)], ...fields]
  blocks.push('  {\n' + ordered.map(([k, v]) => `    ${k}: ${v}`).join(',\n') + '\n  }')
}

// GUARD: a display name is what users read. A backslash in one is a stray escape that shows on
// screen, so generation fails instead of quietly cleaning the next row that arrives pre-escaped.
const escaped = live.filter((r) => String(disp.get(r.id) || '').includes('\\'))
if (escaped.length) {
  console.error(`GUARD FAILED: ${escaped.length} display names contain a backslash: ${escaped.slice(0, 10).map((r) => r.id).join(', ')}`)
  process.exit(1)
}

// The reference file: the scaffold from templates/, its tier block rebuilt from the vocabulary the
// corpus and the template agree on, and the rows in place of the array.
let refSrc = read(path.join(templateDir, 'brandReference.template.js'))
const refTierAt = refSrc.indexOf('export const BOYCOTT_TIERS = ')
if (refTierAt < 0) { console.error('GUARD FAILED: brandReference.template.js carries no BOYCOTT_TIERS export'); process.exit(1) }
const refTierObj = objectAt(refSrc, refSrc.indexOf('{', refTierAt))
const tierLines = ['export const BOYCOTT_TIERS = {']
const tierEntries = Object.entries(TIERS)
tierEntries.forEach(([key, def], i) => {
  tierLines.push(`  ${JSON.stringify(key)}: {`)
  // The tier text is read on the brand card, so a day inside it is spelled in words like a note. publishedAt is
  // left alone: it is the machine date the tier text is checked against, not text a person reads.
  tierLines.push(Object.entries(def).map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify((k === 'ar' || k === 'en') && typeof v === 'string' ? daysInWords(v) : v)}`).join(',\n'))
  tierLines.push('  }' + (i < tierEntries.length - 1 ? ',' : ''))
})
tierLines.push('}')
refSrc = refSrc.slice(0, refTierAt) + tierLines.join('\n') + refSrc.slice(refSrc.indexOf('{', refTierAt) + refTierObj.length)
const refArrayAt = refSrc.indexOf('export const BOYCOTT_BRAND_REFERENCE = ')
if (refArrayAt < 0) { console.error('GUARD FAILED: brandReference.template.js carries no BOYCOTT_BRAND_REFERENCE export'); process.exit(1) }
const refStart = refArrayAt + 'export const BOYCOTT_BRAND_REFERENCE = '.length
const refEnd = refSrc.indexOf('\n]', refStart) + 2
const brandOut = refSrc.slice(0, refStart) + '[\n' + blocks.join(',\n') + '\n]' + refSrc.slice(refEnd)

// ---------------------------------------------------------------- alias table

// A pin states which brand owns a shopper's word: {owner, basis, why}. Every other brand loses that
// alias in the table (still findable by its Latin name), so a pinned word resolves to one row.
const pinsRaw = JSON.parse(read(pinsPath))
const pins = new Map()
for (const [k, v] of Object.entries(pinsRaw)) {
  if (k.startsWith('_')) continue
  pins.set(k, typeof v === 'object' && v ? v.owner : v)
}
const table = new Map()
const pinRemoved = []
for (const r of live) {
  const values = []
  const listed = Array.isArray(r.aliases) ? r.aliases : (r.aliases ? [r.aliases] : [])
  for (const x of listed) if (x && !values.includes(x)) values.push(x)
  // The Arabic pieces of the display name are names a shopper types on their own.
  for (const piece of String(r.name || '').split(/[/(),]/)) {
    const p = piece.trim()
    if (/[\u0600-\u06FF]/.test(p) && !values.includes(p)) values.push(p)
  }
  const key = aliasFold(disp.get(r.id) || r.name)
  const kept = []
  for (const x of values) {
    const owner = pins.get(aliasFold(x))
    if (owner && aliasFold(owner) !== key) { pinRemoved.push([key, x]); continue }
    kept.push(x)
  }
  if (!kept.length) continue
  if (!table.has(key)) table.set(key, [])
  const list = table.get(key)
  for (const x of kept) if (!list.includes(x)) list.push(x)
}

// A retirement moves a name or it moves nothing. It never guesses: the retired row's aliases and its
// qualifier-stripped brand name go to the live row it names, and a name another live row already
// claims is skipped, because adding it would make the name ambiguous and lose it for both.
const liveKeyById = new Map(live.map((r) => [String(r.id), aliasFold(disp.get(r.id) || r.name)]))
const retirementReview = []
const retirementMissing = []
for (const r of retired) {
  // Two markers mean the same thing to the guard: the corpus withdrew the row, or the corpus itself
  // recorded that the retirement is blocked pending a target. Neither names a live row, and the corpus
  // is the record of what was decided, so the generator reads both rather than the corpus renaming.
  if (r.withdrawn || r.retirement_blocked) continue
  const target = r.retired_into
  if (!target) { (r.needs_review ? retirementReview : retirementMissing).push(r.id); continue }
  const key = liveKeyById.get(String(target))
  if (!key) { retirementMissing.push(`${r.id}->${target}`); continue }
  if (!table.has(key)) table.set(key, [])
  const list = table.get(key)
  const claimed = new Set()
  for (const [k2, v2] of table) {
    if (k2 === key) continue
    for (const x2 of [k2, ...v2]) claimed.add(aliasFold(x2))
  }
  for (const x of [...(Array.isArray(r.aliases) ? r.aliases : []).filter(Boolean), brandOf(r)]) {
    if (!x || claimed.has(aliasFold(x))) continue
    if (!list.includes(x)) list.push(x)
  }
}
if (retirementMissing.length) {
  console.error(`GUARD FAILED: retirements that name no live target and are not marked withdrawn: ${retirementMissing.slice(0, 12).join(', ')}`)
  process.exit(1)
}

// A shopper's word is not always the folded form: «Flamin' Hot أشكيف» and «ليز ستاكس» keep the spaces people
// type, and the corpus cannot say that because every generated key is folded. This supplement carries the
// spelling and the row's alias list, nothing else. It renames an entry in place, so the table's order - and the
// generated file's bytes - stay exactly what they were; an entry that matches no generated key fails the build.
if (fs.existsSync(spellingPath)) {
  const spellingRaw = JSON.parse(read(spellingPath))
  const spelled = new Map()
  for (const [k, v] of Object.entries(spellingRaw)) if (!k.startsWith('_') && v && typeof v === 'object') spelled.set(k, v)
  if (spelled.size) {
    const rebuilt = new Map()
    const applied = new Set()
    for (const [key, values] of table) {
      const override = spelled.get(aliasFold(key)) || spelled.get(key)
      if (!override) { rebuilt.set(key, values); continue }
      const nextKey = String(override.key || key)
      const nextValues = Array.isArray(override.aliases) && override.aliases.length ? override.aliases.map(String) : values
      if (rebuilt.has(nextKey)) { console.error('GUARD FAILED: spelling override collides with a key already in the table: ' + nextKey); process.exit(1) }
      rebuilt.set(nextKey, nextValues)
      applied.add(aliasFold(key))
    }
    const unmatched = [...spelled.keys()].filter((k) => !applied.has(aliasFold(k)))
    if (unmatched.length) { console.error('GUARD FAILED: spelling entries that match no generated key: ' + unmatched.join(', ')); process.exit(1) }
    table.clear()
    for (const [k, v] of rebuilt) table.set(k, v)
    console.log('spelled keys applied    :', applied.size)
  }
}

const aliasSrc = read(path.join(templateDir, 'brandAliases.template.js'))
const aliasAt = aliasSrc.indexOf('export const BRAND_ALIASES = ')
if (aliasAt < 0) { console.error('GUARD FAILED: brandAliases.template.js carries no BRAND_ALIASES export'); process.exit(1) }
const aliasEnd = aliasSrc.indexOf('\n}\n', aliasAt) + 3
const aliasLines = ['export const BRAND_ALIASES = {']
for (const [key, values] of table) aliasLines.push(`  ${q(key)}: [${values.map(q).join(', ')}],`)
aliasLines.push('}\n')
const aliasOut = aliasLines.join('\n') + aliasSrc.slice(aliasEnd)

// ---------------------------------------------------------------- loss guard

// A table may not lose a name a shopper can type today. The generator rebuilds from the corpus, so a
// corpus that is smaller than the shipped table silently subtracts brands, and that is the one failure
// nobody notices until someone scans a product and gets no verdict. Before writing, compare the folded
// names in the two shipped tables (keys and values alike, because the app resolves on the folded form)
// with the folded names generated here, and refuse when any of them would disappear.
const parseShippedAliases = (text) => {
  const table = new Map()
  for (const line of text.split('\n')) {
    const m = /^  '([^']+)': \[(.*)\],\s*$/.exec(line)
    if (!m) continue
    table.set(m[1], [...m[2].matchAll(/'((?:[^'\\]|\\.)*)'/g)].map((x) => x[1].replace(/\\\\(.)/g, '$1')))
  }
  return table
}
const allowLoss = new Set(String(argOf('--allow-name-loss', '') || '').split(',').map((x) => aliasFold(x)).filter(Boolean))
const shippedAliasText = fs.existsSync(aliasPath) ? read(aliasPath) : ''
const shippedNames = new Set()
for (const [key, values] of parseShippedAliases(shippedAliasText)) {
  shippedNames.add(aliasFold(key))
  for (const v of values) shippedNames.add(aliasFold(v))
}
const generatedNames = new Set()
for (const [key, values] of table) {
  generatedNames.add(aliasFold(key))
  for (const v of values) generatedNames.add(aliasFold(v))
}
const lostNames = [...shippedNames].filter((n) => n && !generatedNames.has(n) && !allowLoss.has(n))
if (lostNames.length) {
  console.error(`GUARD FAILED: ${lostNames.length} names the app can resolve today would disappear:`)
  for (const n of lostNames.slice(0, 40)) console.error('  ' + n)
  if (lostNames.length > 40) console.error(`  ... and ${lostNames.length - 40} more`)
  console.error('Add them to the corpus, or pass --allow-name-loss with the ones you mean to drop.')
  process.exit(1)
}

// The same guard on the rows themselves: a brand row that ships today and is not in the new table means a
// verdict the app answers with has gone. A retire with no target is how a brand leaves without anyone
// deciding it should, so the row ids are compared before anything is written.
const liveIds = new Set(live.map((r) => String(r.id)))
// A row that leaves is only a loss if nobody decided it should. The corpus records the decision either as
// a withdrawal or as a retirement that names a live row, so those ids are accounted for; a retire with
// neither is still a failure, which is what this guard is for.
const decidedRetirement = new Set(
  retired
    .filter((r) => r.withdrawn || r.retirement_blocked || (r.retired_into && liveIds.has(String(r.retired_into))))
    .map((r) => String(r.id)),
)
const shippedRefText = fs.existsSync(outPath) ? read(outPath) : ''
const lostIds = [...shippedRefText.matchAll(/^\s{4}id: '([^']+)'/gm)]
  .map((m) => m[1])
  .filter((id) => !liveIds.has(id) && !decidedRetirement.has(id) && !allowLoss.has(aliasFold(id)))
if (lostIds.length) {
  console.error(`GUARD FAILED: ${lostIds.length} brand rows that ship today would disappear:`)
  for (const id of lostIds.slice(0, 40)) console.error('  ' + id)
  if (lostIds.length > 40) console.error(`  ... and ${lostIds.length - 40} more`)
  console.error('A retired row needs a retirement target, or --allow-name-loss with the id you mean to drop.')
  process.exit(1)
}

// ---------------------------------------------------------------- report

console.log('corpus rows read        :', rows.length)
console.log('corpus live brands      :', live.length)
console.log('corpus explicit retires :', retired.length)
console.log('retirements to review   :', retirementReview.length, retirementReview.length ? JSON.stringify(retirementReview.slice(0, 12)) : '')
console.log('brand rows written      :', blocks.length)
console.log('pinned aliases removed  :', pinRemoved.length)
console.log('alias entries total     :', table.size)

if (check) {
  let drift = 0
  for (const [file, generated] of [[outPath, brandOut], [aliasPath, aliasOut]]) {
    const current = fs.existsSync(file) ? read(file) : ''
    if (current === generated) continue
    drift++
    const a = current.split('\n')
    const b = generated.split('\n')
    let line = 0
    while (line < a.length && line < b.length && a[line] === b[line]) line++
    console.error('DRIFT in ' + file + ' at line ' + (line + 1))
    console.error('  committed: ' + (a[line] || '').slice(0, 160))
    console.error('  generated: ' + (b[line] || '').slice(0, 160))
  }
  if (drift) { console.error('brand data is out of date: run npm run brand:generate'); process.exit(1) }
  console.log('drift check             : both files match the corpus exactly')
  process.exit(0)
}

fs.writeFileSync(outPath, brandOut)
fs.writeFileSync(aliasPath, aliasOut)
console.log('written                 :', outPath)
console.log('written                 :', aliasPath)
