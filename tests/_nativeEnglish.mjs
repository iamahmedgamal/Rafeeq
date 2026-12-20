import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

// The Android surface is measured from its own Kotlin source by the Android repo's
// scripts/native-english-coverage.py, which reads the keys Android display code asks
// for and the dictionary each call resolves against. This module only reads that
// report. It never compares the two dictionaries: the two surfaces carry different
// screens, so an Android-only entry is not a defect and a shared key can be reached
// by different code on each side.
const repoRoot = fileURLToPath(new URL('..', import.meta.url))
const sibling = fileURLToPath(new URL('../../native-widgets', import.meta.url))
export const ANDROID_ROOT = process.env.NATIVE_ENGLISH_ROOT
  ? path.resolve(process.env.NATIVE_ENGLISH_ROOT)
  : (fs.existsSync(sibling) ? sibling : null)
export const NO_NATIVE = 'no Android checkout is next to this repo and NATIVE_ENGLISH_ROOT is unset; the Android surface is measured in the Android repo'

let cached
function nativeReport() {
  if (cached) return cached
  const script = path.join(ANDROID_ROOT, 'scripts/native-english-coverage.py')
  // A checkout that predates the extractor cannot be measured. Fail with the reason
  // instead of falling back to a weaker literal scrape that would pass without evidence.
  if (!fs.existsSync(script))
    throw new Error(`${ANDROID_ROOT} has no scripts/native-english-coverage.py. Check out an Android commit that carries the source gate, or unset NATIVE_ENGLISH_ROOT.`)
  cached = JSON.parse(execFileSync('python3', [script, '--root', ANDROID_ROOT], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }))
  return cached
}

const where = row => `${row.file}:${row.line} ${row.status}: ${row.key}${row.reason ? ` (${row.reason})` : ''}`

// One measure for the Android surface: every key the Android code asks a dictionary
// for resolves to non-empty English with the template fields it passed, and no Arabic
// UI literal is drawn without the dictionary. Values come from Kotlin source, not from
// the dictionary's own key list, so an unused entry cannot make this pass.
export function androidSurface(dictionary, floors) {
  const r = nativeReport()
  const rows = r.lookups.filter(row => row.dictionary === dictionary)
  const keys = new Set(rows.map(row => row.key))
  if (rows.length < floors.lookups || keys.size < floors.keys)
    throw new Error(`the extractor measured ${rows.length} ${dictionary} lookup sites and ${keys.size} distinct keys, under the ${floors.lookups}/${floors.keys} floor: extraction broke, so this is not evidence of coverage`)
  return { sites: rows.length, keys: keys.size, problems: rows.filter(row => row.status !== 'covered').map(where) }
}

export function androidRawDisplay() {
  const r = nativeReport()
  return { sites: r.lookups.length, raw: r.rawDisplay.filter(row => row.status !== 'covered').map(where) }
}

// The web surface is measured by this repo's own scanner: it resolves the dictionary
// each web display call actually uses, so an unused dictionary entry cannot make it
// pass. Per-dictionary numbers keep the four screens apart instead of one total.
let webCached
function webReport() {
  if (webCached) return webCached
  webCached = JSON.parse(execFileSync(process.execPath, ['scripts/english-surface-coverage.mjs', '--web-only'], { cwd: repoRoot, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }))
  return webCached
}

export function webSurface(dictionaries, floors) {
  const web = webReport().web
  const groups = dictionaries.map(name => web.byDictionary[name] ?? { lookupSites: 0, distinctLookupKeys: 0, missing: [] })
  const sites = groups.reduce((n, g) => n + g.lookupSites, 0)
  const keys = groups.reduce((n, g) => n + g.distinctLookupKeys, 0)
  if (sites < floors.lookups || keys < floors.keys)
    throw new Error(`the web scanner resolved ${sites} lookup sites and ${keys} distinct keys for ${dictionaries.join('+')}, under the ${floors.lookups}/${floors.keys} floor: the scanner broke, so this is not evidence of coverage`)
  return {
    sites, keys,
    missing: groups.flatMap(g => g.missing.map(row => `${row.reader}: ${row.key} at ${row.locations.join(', ')}`)),
  }
}
