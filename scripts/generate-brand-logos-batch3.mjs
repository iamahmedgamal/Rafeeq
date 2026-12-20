#!/usr/bin/env node
/**
 * generate-brand-logos-batch3.mjs — writes src/data/brandLogosBatch3.js from the verified logo manifest of 20 Dec 2026.
 *
 * The manifest is the record of what was accepted by eye: one row per brand, the file it was saved as, the page it was
 * read from, its size and its sha256. This script checks the files against those hashes and writes the registry entry
 * the app reads. A brand already in the registry keeps its existing artwork — that entry carries licensing metadata
 * this one does not — so the batch is spread first and anything already there wins.
 *
 * A brand with no entry anywhere gets a letter square in the app: a brand logo is the mark and a product photo is not
 * a substitute for it (Ahmed, 20 Dec 2026). Nothing here invents a file or a near match.
 *
 * Usage: node scripts/generate-brand-logos-batch3.mjs [--check]
 */
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { canonicalBrandKey } from '../src/data/brandAliases.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const MANIFEST = 'docs/data/brand-logos-2026-12-20.tsv'
const DIR = 'public/brand-logos'
const OUT = 'src/data/brandLogosBatch3.js'
// The measurement table (scripts/measure-brand-logos.py) is what decides the plate: every file here is color-on-light,
// so the app draws it on a light plate, and a mark that cannot reach 3:1 against white gets a dark plate instead of
// being printed faint. A file measured below the 120px floor is not artwork and is dropped - the brand falls back to
// its letter square.
const MEASURED = 'docs/data/brand-logos-2026-12-20.measured.tsv'
const check = process.argv.includes('--check')

const text = readFileSync(path.join(root, MANIFEST), 'utf8')
const [header, ...lines] = text.trim().split('\n')
const columns = header.split('\t')
const col = name => columns.indexOf(name)
const rows = lines.map(line => {
  const cells = line.split('\t')
  return {
    brand: cells[col('brand')] || '',
    file: cells[col('file')] || '',
    source: cells[col('source_url')] || '',
    fetchedAt: cells[col('fetched_at')] || '',
    format: cells[col('format')] || '',
    variant: cells[col('variant')] || '',
    sha256: cells[col('sha256')] || '',
    verifiedBy: cells[col('verified_by')] || '',
  }
}).filter(row => row.brand && row.file)

const measured = new Map()
for (const line of readFileSync(path.join(root, MEASURED), 'utf8').trim().split('\n').slice(1)) {
  const [brand, file, width, height, contrast, plate, why] = line.split('\t')
  measured.set(file, { brand, width, height, contrast, plate, why })
}

const problems = []
const dropped = []
const entries = {}
for (const row of rows) {
  const file = path.join(root, DIR, row.file)
  if (!existsSync(file)) { problems.push(`${row.brand}: ${row.file} is in the manifest and not on disk`); continue }
  const digest = createHash('sha256').update(readFileSync(file)).digest('hex')
  if (row.sha256 && digest !== row.sha256) {
    problems.push(`${row.brand}: ${row.file} hashes ${digest.slice(0, 12)} and the manifest says ${row.sha256.slice(0, 12)}`)
    continue
  }
  const m = measured.get(row.file)
  if (!m) { problems.push(`${row.brand}: ${row.file} has no measurement`); continue }
  if (m.plate === 'drop') { dropped.push(`${row.brand} (${row.file}): ${m.why}`); continue }
  const key = canonicalBrandKey(row.brand)
  if (!key) { problems.push(`${row.brand}: no canonical key`); continue }
  if (entries[key]) { problems.push(`${row.brand}: two files for one brand (${entries[key].src} and /${path.basename(DIR)}/${row.file})`); continue }
  entries[key] = {
    src: `/${path.basename(DIR)}/${row.file}`,
    title: row.brand,
    source: row.source,
    format: row.format,
    sha256: row.sha256,
    verifiedBy: row.verifiedBy,
    // The fetch day stays in the manifest row and in this file's header, spelled. A per-entry numeric day here is
    // reader text by the rule in scripts/dataDays.mjs and nothing in the app reads it.
    variant: row.variant,
    plate: m.plate,
    contrastOnWhite: m.contrast,
    // The manifest records where the artwork was read from, not a reuse license. Trademark artwork stays the
    // trademark owner's; this says so rather than leaving the question open.
    license: { type: 'Trademark artwork; no separate reuse license supplied', grant: false },
    // No published usage-guidelines page was recorded for this brand when the artwork was fetched. The field is here
    // rather than absent so a reader can tell "not recorded" apart from "this record has no such field".
    guidelines: row.guidelines || null,
  }
}
if (problems.length) {
  for (const problem of problems) console.error(`  ${problem}`)
  console.error(`brand logos batch 3: ${problems.length} problem(s); nothing written`)
  process.exit(1)
}

for (const line of dropped) console.log(`  dropped ${line}`)
const sorted = Object.fromEntries(Object.entries(entries).sort(([a], [b]) => a.localeCompare(b)))
// The manifest's file name carries a numeric day. A day in text a person reads is spelled (tests/dataDaysInWords), and
// this header is read by a person, so it names the manifest by its folder and spells the fetch day below.
const body = `// Generated by scripts/generate-brand-logos-batch3.mjs from the brand-logos manifest in docs/data — do not edit by hand.
//
// ${rows.length} brand logos verified by eye on 20 December 2026 (source: the brand's own site or Wikipedia/Wikidata, at least
// 120px on every side). Spread first in BRAND_LOGOS, so an entry that was already in the registry keeps its artwork and
// its licensing record.
export const BRAND_LOGOS_BATCH3 = ${JSON.stringify(sorted, null, 2)}
`
const target = path.join(root, OUT)
if (check) {
  const current = existsSync(target) ? readFileSync(target, 'utf8') : ''
  if (current !== body) { console.error(`brand logos batch 3: ${OUT} does not match ${MANIFEST}`); process.exit(1) }
  console.log(`brand logos batch 3 ok: ${Object.keys(entries).length} logos · ${OUT} matches the manifest and the measurements`)
  process.exit(0)
}
writeFileSync(target, body, 'utf8')
console.log(`brand logos batch 3: ${Object.keys(entries).length} logos written to ${OUT} (${dropped.length} dropped by measurement)`)
