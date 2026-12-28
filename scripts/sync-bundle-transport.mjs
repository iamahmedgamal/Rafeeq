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
import { createHash } from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { keepDays, syncDayCopies, todayCairo } from './dayRecords.mjs'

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
  const seen = new Set()
  const add = file => {
    const key = `${file.mode}/${file.name}`
    if (seen.has(key)) return
    seen.add(key)
    out.push(file)
  }
  for (const [date, set] of Object.entries(index?.buses?.sets || {})) {
    for (const origin of set?.origins || []) {
      if (origin?.file) add({ mode: 'bus', date, name: origin.file, rows: Number(origin.rows) || 0 })
    }
  }
  for (const [date, set] of Object.entries(index?.meta?.sets?.trainsByDate || {})) {
    for (const f of set?.files || []) {
      const name = f?.name || f?.file
      if (name) add({ mode: 'train', date, name, rows: Number(f.rows) || 0 })
    }
  }
  // The header block names the same files as its own dated set; it is added last so a file is listed once, under the
  // day its set gives it. A header naming a file no dated set names is still listed, and the gate will catch it.
  for (const origin of index?.trains?.origins || []) {
    if (origin?.file) add({ mode: 'train', date: index?.meta?.sets?.trains?.travelDate || '', name: origin.file, rows: Number(origin.rows) || 0 })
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

// How many days ride along is a size decision, and the two kinds are not the same size: a bus day is under a megabyte,
// a train day is about 14 MB (measured 20 Dec 2026: 39 files x 348 KB). Ahmed, 20 Dec 2026: buses keep all three days,
// trains keep today only and the rest is fetched from the site.
const argNum = (name, fallback) => {
  const at = process.argv.indexOf(`--${name}`)
  const n = at > -1 ? Number(process.argv[at + 1]) : NaN
  return Number.isFinite(n) && n >= 0 ? n : fallback
}
const keepBuses = argNum('keep-buses', argNum('keep', 0))
const keepTrains = argNum('keep-trains', argNum('keep', 0))

/**
 * The published index narrowed to the newest N days of each kind.
 *
 * The INDEX is narrowed with the files, never only the files: an index that names a day whose files are not on disk is
 * exactly the defect this whole script exists for - the bundle claimed 20 and 21 December while 78 train files were
 * missing. What the bundle declares and what it carries are the same set, by construction.
 */
// Which days the bundle keeps. With a budget of n days the bundle carries today when the index holds it, plus the
// newest of the rest: a bundle that opens on tomorrow while the person wants today is worse than a bundle with one
// day (Ahmed's ruling, 22 Dec 2026 - the default is today, and the bundle is what an offline screen has).
export function keepNewest(index, { buses = 0, trains = 0, today = todayCairo() } = {}) {
  const out = JSON.parse(JSON.stringify(index))
  // Which days ship is dayRecords.keepDays: one rule for buses and trains, and no second copy of it here.
  const newest = (dates, n) => keepDays(dates, n, today)
  const busDates = newest(out?.buses?.dates || [], buses)
  const busSet = {}
  for (const d of busDates) busSet[d] = out.buses.sets[d]
  out.buses = { ...out.buses, dates: busDates, sets: busSet }
  out.buses.total = Object.values(busSet).reduce((n, s) => n + (Number(s?.total) || 0), 0)
  const byDate = out?.meta?.sets?.busesByDate || {}
  const keptByDate = {}
  for (const d of busDates) if (byDate[d]) keptByDate[d] = byDate[d]
  if (out?.meta?.sets) out.meta.sets.busesByDate = keptByDate
  const trainDates = newest(Object.keys(out?.meta?.sets?.trainsByDate || {}), trains)
  const trainsSet = {}
  for (const d of trainDates) trainsSet[d] = out.meta.sets.trainsByDate[d]
  out.meta.sets.trainsByDate = trainsSet
  // The header block (trains.origins, trains.dates, trains.sets, meta.sets.trains) describes one day and names its
  // files. Left alone while the dated sets were trimmed, it named 19 December's files while the bundle carried 21
  // December's, so the app asked for files that were not there and the train screen came back empty. The header now
  // describes the newest day the bundle actually carries, with that day's own read stamps.
  if (out.trains && trainDates.length) {
    // One day in the bundle, not two (Ahmed, 25 Dec 2026): the train header names the day the bus header names when the
    // bundle carries it, and only falls back to the newest day otherwise. Before this, every build rewrote the train
    // header to the newest day while the bus header stayed on the baseline day, so the same index said 26 Dec for the
    // trains and 25 Dec for the buses - the fix in transport-fetch was undone by the next sync.
    const busDay = String(out?.meta?.sets?.buses?.travelDate || '')
    const day = busDay && trainDates.includes(busDay) ? busDay : trainDates[trainDates.length - 1]
    const set = trainsSet[day] || {}
    // From the dated set's own files, never from trains.sets[day].origins: those entries carry the sha256 of the read that
    // first wrote them, and the header has to describe the bytes the index ships.
    const header = (set.files || []).map(f => ({ origin: f.originAr || f.origin, file: f.name, rows: f.rows, sha256: f.sha256 }))
    const origins = header.filter(o => o && o.file)
    const rows = Number(set.rows) || origins.reduce((n, o) => n + (Number(o.rows) || 0), 0)
    const sets = {}
    for (const d of trainDates) sets[d] = (out.trains.sets && out.trains.sets[d]) || trainsSet[d]
    // total means every row the bundle carries, summed over its dated sets - the same meaning buses.total has.
    const sum = trainDates.reduce((n, d) => n + (Number(trainsSet[d]?.rows) || 0), 0)
    out.trains = { ...out.trains, dates: trainDates, sets, origins, total: sum }
    if (out.trains.note) out.trains.note = `قطارات ${day}: ${rows} صفًّا على ${origins.length} نقطة قيام، قراءة ${set.fetchedAt || ''} من obs.enr.gov.eg.`
    if (out.meta?.sets?.trains) out.meta.sets.trains = { ...out.meta.sets.trains, travelDate: day, fetchedAt: set.fetchedAt, fetchedFrom: set.fetchedFrom, fetchedTo: set.fetchedTo, ...(set.fetchedAtIso ? { fetchedAtIso: set.fetchedAtIso } : {}) }
  }
  return out
}

const RUNNING = !!(process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1])
if (RUNNING) {
  if (!existsSync(SRC_INDEX)) {
    console.log('::notice::no published transport index in this tree; the bundle is left as it is')
    process.exit(0)
  }
  const full = JSON.parse(readFileSync(SRC_INDEX, 'utf8'))
  const published = keepNewest(full, { buses: keepBuses, trains: keepTrains })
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
  // The copies of a day are reconciled first, then every hash is stamped from the bytes the bundle ships. In that
  // order and not the other way round: syncDayCopies copies one description of a day over the other, so a hash stamped
  // before it is overwritten by the published one - which is exactly how the dated train set kept 199f07ed (the
  // 465,909-byte public file) while the bundle carried 409,655 bytes of the same rows, and the app reads the dated
  // set, not the header (TransportPrices.kt takes f["sha256"] from the dated list).
  syncDayCopies(next)
  const bundleHash = (mode, name) => {
    const file = path.join(DST_DIR, mode, name)
    return existsSync(file) ? createHash('sha256').update(readFileSync(file)).digest('hex') : ''
  }
  // Both shapes the index uses: `file` in the header and in a bus day, `name` in a dated train set.
  // The key is `file` in the header and in a bus day, `name` in a dated train set - and syncDayCopies may have
  // rewritten one shape into the other, so the name is read from whichever key the entry actually carries.
  const stampList = (mode, list) => {
    for (const entry of list || []) {
      const name = entry?.file || entry?.name
      if (name) entry.sha256 = bundleHash(mode, name)
    }
  }
  stampList('train', next.trains?.origins)
  for (const set of Object.values(next.trains?.sets || {})) stampList('train', set?.files || set?.origins)
  for (const set of Object.values(next.meta?.sets?.trainsByDate || {})) stampList('train', set?.files)
  for (const set of Object.values(next.buses?.sets || {})) stampList('bus', set?.origins)
  for (const set of Object.values(next.meta?.sets?.busesByDate || {})) stampList('bus', set?.origins)
  // What the tool could not see before: whether the hash it wrote describes the file next to it. Counted here, printed
  // in the table, and fatal - a number nobody compares is not a check.
  const hashBad = []
  const checkList = (mode, list) => {
    for (const entry of list || []) {
      const name = entry?.file || entry?.name
      if (!name) continue
      const want = bundleHash(mode, name)
      if (entry.sha256 !== want) hashBad.push(`${mode}/${name}: index says ${String(entry.sha256).slice(0, 12)}… and the bundle holds ${want.slice(0, 12)}…`)
    }
  }
  checkList('train', next.trains?.origins)
  for (const set of Object.values(next.trains?.sets || {})) checkList('train', set?.files || set?.origins)
  for (const set of Object.values(next.meta?.sets?.trainsByDate || {})) checkList('train', set?.files)
  for (const set of Object.values(next.buses?.sets || {})) checkList('bus', set?.origins)
  for (const set of Object.values(next.meta?.sets?.busesByDate || {})) checkList('bus', set?.origins)
  if (hashBad.length) {
    console.error(`::error::${hashBad.length} hashes in the bundle index do not describe the bytes beside them`)
    for (const h of hashBad.slice(0, 10)) console.error(`  ${h}`)
    if (!process.argv.includes('--write')) process.exit(1)
  }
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

  // The final gate, and the thing a person reads: for every day the bundle will carry, the rows the index claims, the
  // rows the files hold, and whether the day is complete - beside the same day as published. Any difference fails.
  const table = []
  let mismatch = 0
  const dayRows = (mode, date) => {
    if (mode === 'bus') {
      const set = published?.buses?.sets?.[date]
      return { index: Number(set?.total) || 0, complete: set?.complete === true, files: (set?.origins || []).length }
    }
    const set = published?.meta?.sets?.trainsByDate?.[date]
    return { index: Number(set?.rows) || 0, complete: set?.complete === true, files: (set?.files || []).length }
  }
  for (const [mode, dates] of [['bus', published?.buses?.dates || []], ['train', Object.keys(published?.meta?.sets?.trainsByDate || {})]]) {
    for (const date of dates) {
      const claim = dayRows(mode, date)
      const mine = files.filter(f => f.mode === mode && f.date === date)
      const missing = mine.filter(f => !existsSync(path.join(DST_DIR, mode, f.name))).length
      const onDisk = mine.reduce((n, f) => n + Math.max(rowsIn(path.join(DST_DIR, mode, f.name)), 0), 0)
      const asPublished = mode === 'bus'
        ? Number(full?.buses?.sets?.[date]?.total) || 0
        : Number(full?.meta?.sets?.trainsByDate?.[date]?.rows) || 0
      const ok = missing === 0 && claim.index === onDisk && claim.index === asPublished
      if (!ok) mismatch += 1
      // Per operator, not only per day: on 28 Dec 2026 the bundle carried Go Bus at 210 rows while the published index
      // held 566, and the day totals were the one number anybody compared, so the difference rode along. A person reads
      // one operator's rows, so the gate compares those.
      if (mode === 'bus') {
        const operatorRows = indexLike => {
          const out = {}
          for (const o of (indexLike?.buses?.sets?.[date]?.origins || [])) {
            const key = String(o?.operator || '')
            out[key] = (out[key] || 0) + (Number(o?.rows) || 0)
          }
          return out
        }
        const mineOps = operatorRows(published)
        const publishedOps = operatorRows(full)
        const diffs = [...new Set([...Object.keys(mineOps), ...Object.keys(publishedOps)])]
          .filter(key => (mineOps[key] || 0) !== (publishedOps[key] || 0))
          .map(key => `${key}: bundle ${mineOps[key] || 0}, published ${publishedOps[key] || 0}`)
        if (diffs.length) {
          mismatch += 1
          console.error(`::error::${date} operator rows disagree between the bundle and the published index: ${diffs.join(' | ')}`)
        }
      }
      table.push({ kind: mode, date, indexRows: claim.index, fileRows: onDisk, filesMissing: missing, publishedRows: asPublished, complete: claim.complete, ok })
    }
  }
  console.log(JSON.stringify({
    days: { buses: published?.buses?.dates || [], trains: Object.keys(published?.meta?.sets?.trainsByDate || {}) },
    files: files.length,
    copied,
    unchanged,
    indexChanged,
    bundleBytes: size,
    wrote: process.argv.includes('--write'),
    table,
    mismatch,
  }, null, 2))
  if (mismatch) {
    console.error(`::error::${mismatch} days do not agree between the bundle's index, its files and the published data`)
    process.exitCode = 1
  }
  if (!process.argv.includes('--write') && (copied || indexChanged)) {
    console.error(`::error::the bundle is behind the published data: ${copied} files to copy, index ${indexChanged ? 'stale' : 'current'}`)
    process.exitCode = 1
  }
}
