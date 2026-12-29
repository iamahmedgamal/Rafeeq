// Provenance audit over the data files this app ships.
//
// Why it exists: an inventory that asks every row for its own `source` field calls a file sourceless when the
// file declares one source for all of its rows at the top (a PDF read once, with its url, md5, page count and
// read date). That is a provenance recorded once, not a provenance missing. Ahmed's rule is that every number
// carries its source; it does not say the same url has to be pasted onto 239 rows, where one stale copy is a
// wrong source nothing else points at.
//
// So a row is counted as sourced when either:
//   - the row itself carries an http(s) source (source, sourceUrl, link, url, href, sources[]), or
//   - the file it lives in declares a source document at file level (an exported *_SOURCE object with an
//     http(s) url plus md5 / pages / checkedAt / builtAt / publisher), and the row carries the page or id
//     that places it inside that document (`page`, `documentPage`, `sourcePage`).
//
// The report prints two different numbers, because they are two different problems:
//   rows without a source        a row that says a number with nothing behind it
//   files without a source       a whole file whose rows have nothing behind them anywhere
//
// Usage: node scripts/audit-provenance.mjs [--json] [--verify]
//   --verify downloads each file-level source url once and compares it with the recorded md5. Network, so it is
//   never part of the build.
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const repo = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const DATA = path.join(repo, 'src/data')
const asJson = process.argv.includes('--json')
const verify = process.argv.includes('--verify')

const HTTP = /^https?:\/\//i
const SOURCE_KEYS = ['source', 'sourceUrl', 'sourceURL', 'link', 'url', 'href', 'documentUrl', 'sources', 'sourceLink']
const DATE_KEYS = ['checkedAt', 'verifiedAt', 'reviewedAt', 'sourceCheckedAt', 'readAt', 'updatedAt', 'lastChecked', 'sourceDocumentDate', 'date']
const PLACE_KEYS = ['page', 'documentPage', 'sourcePage']
// 29 Dec 2026 (main): "no source" is not one state, it is three, and a boolean hides the difference.
//   external  - a fact from outside: it needs a link on the row, or a file-level document plus the row's place in it.
//   internal  - we defined it: a join map, a classification, an order, a schema, a registry, the site's own pages.
//               Forcing a source on it produces an invented source, which is the one thing the rule forbids.
//   community - it came from people: a tip's source is a thread, not a published url.
// A file declares its state in an exported `*_PROVENANCE` object with a `reason` in Arabic, one line, in the file
// itself. A declaration without a reason is a defect and is reported as one; the default stays `external`.
const STATES = ['external', 'internal', 'community']
const PROVENANCE_KEYS = ['provenance', 'PROVENANCE']

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)

function walk(dir) {
  const out = []
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name)
    const stat = statSync(full)
    if (stat.isDirectory()) out.push(...walk(full))
    else if (name.endsWith('.js') && !name.endsWith('.generated.js')) out.push(full)
  }
  return out
}

function httpValues(row) {
  const found = []
  for (const key of SOURCE_KEYS) {
    const value = row[key]
    if (typeof value === 'string' && HTTP.test(value)) found.push(value)
    if (Array.isArray(value)) for (const item of value) {
      if (typeof item === 'string' && HTTP.test(item)) found.push(item)
      if (isObject(item)) for (const inner of Object.values(item)) if (typeof inner === 'string' && HTTP.test(inner)) found.push(inner)
    }
    if (isObject(value)) for (const inner of Object.values(value)) if (typeof inner === 'string' && HTTP.test(inner)) found.push(inner)
  }
  return [...new Set(found)]
}

const hasDate = (row) => DATE_KEYS.some((key) => typeof row[key] === 'string' && row[key].trim() !== '')
const hasPlace = (row) => PLACE_KEYS.some((key) => row[key] !== undefined && row[key] !== null)

// A source document declared once for a whole file: url + something that pins the copy.
function declaredSource(exports) {
  for (const [name, value] of Object.entries(exports)) {
    if (!isObject(value)) continue
    const urls = Object.entries(value).filter(([, v]) => typeof v === 'string' && HTTP.test(v))
    if (!urls.length) continue
    const pins = ['md5', 'sha256', 'pages', 'checkedAt', 'builtAt', 'publisher', 'readMethod'].filter((key) => value[key] !== undefined && value[key] !== null && value[key] !== '')
    if (!pins.length) continue
    if (!/SOURCE|_source|source$/i.test(name) && !value.url) continue
    return { name, url: urls[0][1], md5: value.md5 || null, pages: value.pages || null, checkedAt: value.checkedAt || value.builtAt || null, pins }
  }
  return null
}

function declaredState(exports) {
  for (const [name, value] of Object.entries(exports)) {
    if (!isObject(value)) continue
    const state = String(value.provenance || value.PROVENANCE || '')
    if (!STATES.includes(state)) continue
    if (!/_PROVENANCE$/i.test(name)) continue
    return { state, reason: String(value.reason || '').trim(), name }
  }
  return null
}

// A file can hold sets of different provenance - one data module carries our own hubs beside rows read from an
// authority. So a `*_PROVENANCE` export may also be a map keyed by the set's export name:
// `{ MICROBUS_HUBS: { provenance: 'community', reason: '…' } }`. A set without an entry falls back to the file.
function setStates(exports) {
  const out = new Map()
  for (const [name, value] of Object.entries(exports)) {
    if (!isObject(value) || !/_PROVENANCE$/i.test(name)) continue
    for (const [set, entry] of Object.entries(value)) {
      if (!isObject(entry)) continue
      const state = String(entry.provenance || '')
      if (!STATES.includes(state)) continue
      out.set(set, { state, reason: String(entry.reason || '').trim() })
    }
  }
  return out
}

function rowSets(exports) {
  const sets = []
  for (const [name, value] of Object.entries(exports)) {
    if (Array.isArray(value) && value.length && value.every(isObject)) sets.push({ name, rows: value })
  }
  return sets
}

const files = walk(DATA)
const perFile = []
const unread = []
for (const file of files) {
  const rel = path.relative(repo, file).split(path.sep).join('/')
  let exports
  try {
    exports = await import(pathToFileURL(file).href)
  } catch (error) {
    unread.push({ file: rel, error: String(error && error.message || error).slice(0, 160) })
    continue
  }
  const sets = rowSets(exports)
  const rows = sets.flatMap((set) => set.rows)
  if (!rows.length) continue
  const declared = declaredSource(exports)
  const state = declaredState(exports)
  const provenance = state?.state || 'external'
  const perSet = setStates(exports)
  let withOwnSource = 0
  let dated = 0
  let coveredByFile = 0
  let nothing = 0
  let unconfirmed = 0
  for (const set of sets) {
    const setState = perSet.get(set.name)
    const setProvenance = setState?.state || provenance
    for (const row of set.rows) {
      const own = httpValues(row).length > 0
      if (own) withOwnSource += 1
      if (hasDate(row)) dated += 1
      if (own) continue
      if (declared && hasPlace(row)) { coveredByFile += 1; continue }
      if (setProvenance !== 'external') continue
      // 29 Dec 2026 (main): a row we know is unconfirmed is a different fact from a row with nothing behind it. It says
      // so itself (`unconfirmed: true`), and it is counted under its own name instead of being folded into "no source" -
      // the difference between "we have not checked" and "we have nothing to check against" is the whole point.
      if (row.unconfirmed === true) unconfirmed += 1
      else nothing += 1
    }
  }
  const setRows = new Map(sets.map((set) => [set.name, set.rows.length]))
  const setDeclarations = [...perSet.entries()].map(([set, entry]) => ({ set, ...entry, rows: setRows.get(set) || 0, withoutReason: !entry.reason }))
  perFile.push({ file: rel, rows: rows.length, withOwnSource, dated, coveredByFile, nothing, unconfirmed, declared, provenance, provenanceReason: state?.reason || '', provenanceWithoutReason: provenance !== 'external' && !state?.reason, setProvenance: setDeclarations })
}

const totals = perFile.reduce((acc, entry) => ({
  files: acc.files + 1,
  rows: acc.rows + entry.rows,
  withOwnSource: acc.withOwnSource + entry.withOwnSource,
  dated: acc.dated + entry.dated,
  coveredByFile: acc.coveredByFile + entry.coveredByFile,
  nothing: acc.nothing + entry.nothing,
  unconfirmed: acc.unconfirmed + entry.unconfirmed,
}), { files: 0, rows: 0, withOwnSource: 0, dated: 0, coveredByFile: 0, nothing: 0, unconfirmed: 0 })

const filesWithNothing = perFile.filter((entry) => entry.withOwnSource === 0 && entry.coveredByFile === 0 && entry.provenance === 'external')
const declaredInternal = perFile.filter((entry) => entry.provenance === 'internal')
const declaredCommunity = perFile.filter((entry) => entry.provenance === 'community')
const declaredWithoutReason = perFile.filter((entry) => entry.provenanceWithoutReason || entry.setProvenance.some((set) => set.withoutReason))
const rowsWithNothing = perFile.filter((entry) => entry.nothing > 0)

let verified = null
if (verify) {
  verified = []
  for (const entry of perFile.filter((item) => item.declared && item.declared.md5)) {
    const { url, md5 } = entry.declared
    try {
      const response = await fetch(url)
      const buffer = Buffer.from(await response.arrayBuffer())
      const digest = createHash('md5').update(buffer).digest('hex')
      verified.push({ file: entry.file, url, recorded: md5, live: digest, matches: digest === md5, status: response.status, bytes: buffer.length })
    } catch (error) {
      verified.push({ file: entry.file, url, recorded: md5, live: null, matches: false, error: String(error && error.message || error).slice(0, 160) })
    }
  }
}

const result = {
  totals,
  split: {
    rowsWithoutSource: totals.nothing,
    rowsSourcedByFileLevelDocument: totals.coveredByFile,
    rowsWithTheirOwnSource: totals.withOwnSource,
    rowsUnconfirmed: totals.unconfirmed,
    rowsDeclaredInternal: declaredInternal.reduce((n, e) => n + e.rows, 0),
    rowsDeclaredCommunity: declaredCommunity.reduce((n, e) => n + e.rows, 0),
    filesDeclaredWithoutAReason: declaredWithoutReason.map((e) => e.file),
    filesWithoutAnySource: filesWithNothing.length,
    filesWhoseRowsHaveNothing: rowsWithNothing.length,
  },
  filesWithoutAnySource: filesWithNothing.map((entry) => ({ file: entry.file, rows: entry.rows })),
  perFile: perFile
    .map(({ declared, ...rest }) => ({ ...rest, declaredSource: declared ? { name: declared.name, url: declared.url, md5: declared.md5, pages: declared.pages, checkedAt: declared.checkedAt } : null }))
    .sort((a, b) => b.nothing - a.nothing),
  unread,
  verified,
}

if (asJson) {
  console.log(JSON.stringify(result, null, 2))
} else {
  console.log(`files read: ${totals.files}   rows: ${totals.rows}`)
  console.log(`  own source on the row:        ${totals.withOwnSource}`)
  console.log(`  covered by a file-level doc:  ${totals.coveredByFile}`)
  console.log(`  a date on the row:            ${totals.dated}`)
  console.log(`  nothing behind the row:       ${totals.nothing}   <-- rows without a source`)
  console.log(`  files with no source at all:  ${filesWithNothing.length}   <-- files without a source`)
  if (unread.length) console.log(`  files that could not be imported: ${unread.length}`)
  console.log('')
  for (const entry of result.perFile.slice(0, 25)) {
    const doc = entry.declaredSource ? `doc:${entry.declaredSource.url.split('/').pop()}` : ''
    console.log(`${String(entry.nothing).padStart(5)} nothing  ${String(entry.coveredByFile).padStart(5)} by-doc  ${String(entry.rows).padStart(6)} rows  ${entry.file}  ${doc}`)
  }
  if (verified) for (const item of verified) console.log(`${item.matches ? 'md5 OK ' : 'md5 DIFF'}  ${item.url}  ${item.file}`)
}
