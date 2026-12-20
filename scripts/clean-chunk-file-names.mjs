// Renames transport chunk files the app's batch gate refuses, and points the index at the new names.
//
// The gate accepts Latin letters, digits and hyphens only. The writer used the operator's own display name, so 21
// December shipped `bus-1221-Super Jet (Arab Union for Land Transport)-01.json`: spaces and parentheses, refused, and
// the whole day never reached the app (Ahmed, 20 Dec 2026). The writer slugs the name now (webChunkName in
// scripts/transport-fetch.mjs); this renames what was written before that and rewrites the index to match, because a
// file name in the index that is not on disk is a day the reader cannot load.
//
// Usage: node scripts/clean-chunk-file-names.mjs [--write]
//   Without --write it lists what it would rename and exits non-zero when something is left to do.
import { readFileSync, writeFileSync, readdirSync, renameSync, existsSync, unlinkSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { syncDayCopies } from './dayRecords.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const INDEX = path.join(root, 'public', 'data', 'transport-prices.index.json')
const DIR = path.join(root, 'public', 'data', 'transportPrices')

const clean = name => /^[A-Za-z0-9][A-Za-z0-9.-]*\.json$/.test(name)

/** The clean name for one chunk: the mode, the day, the slugged operator, and the same number it had. */
export function cleanNameFor(file, mode, date, operator) {
  const stamp = date.slice(5).replace('-', '')
  const num = (String(file).match(/-(\d+)\.json$/) || [, '01'])[1]
  const slug = String(operator || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'operator'
  return `${mode}-${stamp}-${slug}-${num}.json`
}

/** Every index entry that names a file, with the mode and day it belongs to. */
export function fileEntries(index) {
  const out = []
  for (const [date, set] of Object.entries(index?.buses?.sets || {})) {
    for (const origin of set?.origins || []) {
      if (origin?.file) out.push({ mode: 'bus', date, operator: origin.operator, holder: origin, key: 'file' })
    }
  }
  for (const [date, set] of Object.entries(index?.meta?.sets?.trainsByDate || {})) {
    for (const f of set?.files || []) {
      const name = f?.name || f?.file
      if (name) out.push({ mode: 'train', date, operator: f.operator || 'enr', holder: f, key: f?.name ? 'name' : 'file' })
    }
  }
  return out
}

const RUNNING = !!(process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1])
if (RUNNING) {
  const index = JSON.parse(readFileSync(INDEX, 'utf8'))
  const plan = []
  for (const entry of fileEntries(index)) {
    const file = entry.holder[entry.key]
    if (clean(file)) continue
    plan.push({ ...entry, from: file, to: cleanNameFor(file, entry.mode, entry.date, entry.operator) })
  }
  const stale = []
  for (const mode of ['bus', 'train']) {
    const dir = path.join(DIR, mode)
    if (!existsSync(dir)) continue
    for (const name of readdirSync(dir)) if (!clean(name)) stale.push(`${mode}/${name}`)
  }
  console.log(JSON.stringify({ renames: plan.length, staleFiles: stale.length, sample: plan.slice(0, 3).map(p => [p.from, p.to]) }, null, 2))
  if (process.argv.includes('--write')) {
    const failed = []
    for (const p of plan) {
      const dir = path.join(DIR, p.mode)
      const from = path.join(dir, p.from)
      const to = path.join(dir, p.to)
      // Two index entries can name the same file, and a rename that already happened is not an error: the name in the
      // index is what matters, and it is written below either way.
      if (existsSync(from) && from !== to) {
        try {
          if (existsSync(to)) unlinkSync(to)
          renameSync(from, to)
        } catch (error) {
          failed.push(`${p.from}: ${error?.code || error?.message || error}`)
          continue
        }
      }
      p.holder[p.key] = p.to
    }
    if (failed.length) console.error('::warning::' + failed.length + ' renames failed: ' + failed.slice(0, 5).join(' | '))
    // A file the index does not name is a file nothing can load; the old names go once their content is renamed.
    const named = new Set(fileEntries(index).map(e => `${e.mode}/${e.holder[e.key]}`))
    for (const rel of stale) {
      if (named.has(rel)) continue
      const [mode, name] = rel.split('/')
      unlinkSync(path.join(DIR, mode, name))
    }
    syncDayCopies(index)
    writeFileSync(INDEX, JSON.stringify(index, null, 1) + '\n', 'utf8')
    console.log('written')
  } else if (plan.length || stale.length) {
    console.error(`::error::${plan.length} index entries and ${stale.length} files still carry a name the gate refuses`)
    process.exitCode = 1
  }
}
