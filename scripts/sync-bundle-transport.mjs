// Copies the published transport days into the app bundle.
//
// The site reads public/data/transport-prices.index.json; the app reads src/data/transportPrices.index.json, which is
// built into the APK. On 20 December the site held three bus days (19, 20, 21) and the bundle held one, so the app
// showed a thinner picture than the site for the same day and nobody was told (Ahmed, 20 Dec 2026). This copies what is
// already published - it does not read any operator and it invents nothing - and it is part of the build, so the two
// cannot drift apart again.
//
// The gate comes before any write: every file the published index names must exist with the row count it claims, and
// the same must be true in the bundle after copying. One mismatch and nothing is written.
//
// Usage: node scripts/sync-bundle-transport.mjs [--write]
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, unlinkSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SRC_INDEX = path.join(root, 'public', 'data', 'transport-prices.index.json')
const DST_INDEX = path.join(root, 'src', 'data', 'transportPrices.index.json')
const SRC_DIR = path.join(root, 'public', 'data', 'transportPrices')
const DST_DIR = path.join(root, 'src', 'data', 'transportPrices')

const rowsIn = file => {
  try {
    const rows = JSON.parse(readFileSync(file, 'utf8'))
    return Array.isArray(rows) ? rows.length : -1
  } catch {
    return -1
  }
}

/** Every file the published index names, with the day and row count it claims. */
export function publishedFiles(index) {
  const out = []
  for (const [date, set] of Object.entries(index?.buses?.sets || {})) {
    for (const origin of set?.origins || []) {
      if (origin?.file) out.push({ mode: 'bus', date, name: origin.file, rows: Number(origin.rows) || 0 })
    }
  }
  for (const [date, set] of Object.entries(index?.meta?.sets?.trainsByDate || {})) {
    for (const f of set?.files || []) {
      const name = f?.name || f?.file
      if (name) out.push({ mode: 'train', date, name, rows: Number(f.rows) || 0 })
    }
  }
  return out
}

/** The bundle index, with the published days in it and nothing else touched. */
export function mergedBundleIndex(bundle, published) {
  const next = { ...bundle }
  next.buses = { ...(published.buses || {}) }
  next.trains = { ...(published.trains || {}) }
  next.meta = { ...(bundle?.meta || {}), ...(published.meta || {}) }
  return next
}

// --keep N keeps only the newest N days of each kind. The published site can hold a week; the bundle travels inside an
// APK, where a train day is about 14 MB (measured 20 Dec 2026: 39 files x 348 KB), so how many days ride along is a
// size decision, not a data one.
const keepArg = (() => {
  const at = process.argv.indexOf('--keep')
  const n = at > -1 ? Number(process.argv[at + 1]) : 0
  return Number.isFinite(n) && n > 0 ? n : 0
})()

/** The published index narrowed to the newest N days of each kind, when --keep is given. */
export function keepNewest(index, keep) {
  if (!keep) return index
  const out = JSON.parse(JSON.stringify(index))
  const newest = dates => [...dates].sort().slice(-keep)
  const busDates = newest(out?.buses?.dates || [])
  const busSet = {}
  for (const d of busDates) busSet[d] = out.buses.sets[d]
  out.buses = { ...out.buses, dates: busDates, sets: busSet }
  out.buses.total = Object.values(busSet).reduce((n, s) => n + (Number(s?.total) || 0), 0)
  const trainDates = newest(Object.keys(out?.meta?.sets?.trainsByDate || {}))
  const trains = {}
  for (const d of trainDates) trains[d] = out.meta.sets.trainsByDate[d]
  out.meta.sets.trainsByDate = trains
  return out
}

const RUNNING = !!(process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1])
if (RUNNING) {
  if (!existsSync(SRC_INDEX)) {
    console.log('::notice::no published transport index in this tree; the bundle is left as it is')
    process.exit(0)
  }
  const published = keepNewest(JSON.parse(readFileSync(SRC_INDEX, 'utf8')), keepArg)
  const bundle = existsSync(DST_INDEX) ? JSON.parse(readFileSync(DST_INDEX, 'utf8')) : {}
  const files = publishedFiles(published)

  // Gate: the published index must describe files that are really there, with the rows it claims.
  const problems = []
  for (const f of files) {
    const from = path.join(SRC_DIR, f.mode, f.name)
    if (!existsSync(from)) problems.push(`missing in public/data: ${f.mode}/${f.name}`)
    else if (rowsIn(from) !== f.rows) problems.push(`row count differs: ${f.mode}/${f.name} has ${rowsIn(from)}, the index says ${f.rows}`)
  }
  if (problems.length) {
    console.error(`::error::the published index does not match its files, so nothing was copied (${problems.length} problems)`)
    for (const p of problems.slice(0, 10)) console.error(`  ${p}`)
    process.exit(1)
  }

  // The published files are written one row per line for a reader to diff; the bundle ships them minified, because
  // 48 MB of pretty JSON in an APK is 17 MB of the same rows (measured 20 Dec 2026).
  const bundled = rows => Buffer.from(JSON.stringify(rows), 'utf8')
  let copied = 0
  let unchanged = 0
  for (const f of files) {
    const from = path.join(SRC_DIR, f.mode, f.name)
    const to = path.join(DST_DIR, f.mode, f.name)
    const next = bundled(JSON.parse(readFileSync(from, 'utf8')))
    if (existsSync(to) && readFileSync(to).equals(next)) {
      unchanged += 1
      continue
    }
    copied += 1
    if (process.argv.includes('--write')) {
      mkdirSync(path.dirname(to), { recursive: true })
      writeFileSync(to, next)
    }
  }

  const next = mergedBundleIndex(bundle, published)
  const indexChanged = JSON.stringify(next) !== JSON.stringify(bundle)
  if (process.argv.includes('--write')) {
    writeFileSync(DST_INDEX, JSON.stringify(next, null, 1) + '\n', 'utf8')
    // A chunk in the bundle that the index does not name is a file nothing can load; the published days are the set.
    const named = new Set(files.map(f => `${f.mode}/${f.name}`))
    for (const mode of ['bus', 'train']) {
      const dir = path.join(DST_DIR, mode)
      if (!existsSync(dir)) continue
      for (const name of readdirSync(dir)) {
        if (named.has(`${mode}/${name}`)) continue
        unlinkSync(path.join(dir, name))
      }
    }
    // Verify what was just written, not what was intended.
    const after = publishedFiles(next)
    const bad = after.filter(f => {
      const to = path.join(DST_DIR, f.mode, f.name)
      return !existsSync(to) || rowsIn(to) !== f.rows
    })
    if (bad.length) {
      console.error(`::error::${bad.length} files did not land in the bundle as the index describes them`)
      for (const b of bad.slice(0, 10)) console.error(`  ${b.mode}/${b.name}`)
      process.exit(1)
    }
  }

  const size = (() => {
    let total = 0
    const walk = dir => {
      if (!existsSync(dir)) return
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, entry.name)
        if (entry.isDirectory()) walk(p)
        else total += readFileSync(p).length
      }
    }
    walk(DST_DIR)
    return total
  })()

  console.log(JSON.stringify({
    days: { buses: published?.buses?.dates || [], trains: Object.keys(published?.meta?.sets?.trainsByDate || {}) },
    files: files.length,
    copied,
    unchanged,
    indexChanged,
    bundleBytes: size,
    wrote: process.argv.includes('--write'),
  }, null, 2))
  if (!process.argv.includes('--write') && (copied || indexChanged)) {
    console.error(`::error::the bundle is behind the published data: ${copied} files to copy, index ${indexChanged ? 'stale' : 'current'}`)
    process.exitCode = 1
  }
}
