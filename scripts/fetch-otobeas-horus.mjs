#!/usr/bin/env node
// Write Horus's rows for one travel day into the published transport data, from the Otobeas marketplace.
//
// Horus is an ADDITIONAL source, not one of the four the day is judged on (scripts/busOperators.mjs). A day where
// Otobeas did not answer is not an incomplete day: we do not know something about one company, which is a different
// statement from "the company runs nothing". So this script never touches `complete`, never calls the completeness
// rule, and only adds rows to a day the real pipeline already read.
//
// Three rules it keeps, from the decision on 28 Dec 2026:
// 1. A day that was not read by the pipeline is refused rather than created: writing Horus alone would make an
//    unread day look like a published one.
// 2. A failed read removes that day's Horus rows instead of leaving yesterday's behind, and records the failure in
//    meta.sources[date].otobeas so a silent three-day gap can be raised as a data question.
// 3. The rows carry their own source string, which names Otobeas as a resale marketplace rather than the operator.
//
// Usage:
//   node scripts/fetch-otobeas-horus.mjs --date 2026-12-28            # dry run: prints the counter impact
//   node scripts/fetch-otobeas-horus.mjs --date 2026-12-28 --write    # writes chunks, index and source metadata
//   node scripts/fetch-otobeas-horus.mjs --date 2026-12-28 --gentle --write   # what the daily run uses, see gentlePairs
import { readFile, writeFile, readdir, unlink, mkdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { horusRows, OTOBEAS_SOURCE } from './otobeas-horus.mjs'
import { syncDayCopies } from './dayRecords.mjs'
import { mergeWebSet, webChunkName, fileSlug } from './transport-fetch.mjs'

const REPO = dirname(dirname(fileURLToPath(import.meta.url)))
const PUBLIC_INDEX = join(REPO, 'public/data/transport-prices.index.json')
const PUBLIC_DIR = join(REPO, 'public/data/transportPrices/bus')
// The city list is walked once and then kept: every run that re-walked it spent five requests of the site's patience
// on a list that changes when a city is added, not when a day is read.
const PAIRS_CACHE = join(REPO, 'public/data/otobeas-cities.json')
const OPERATOR = 'Horus'
const API = 'https://connect.otobeas.com/api/v1/ticket/customer'
const HEADERS = { accept: 'application/json', 'user-agent': 'Rafeeq/1.0 (+https://rafeeq-eg.pages.dev)' }

const argOf = name => {
  const i = process.argv.indexOf(`--${name}`)
  return i === -1 ? null : process.argv[i + 1]
}
const write = process.argv.includes('--write')

const todayCairo = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date())

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

/**
 * The marketplace answers 429 when it is asked too fast: 28 Dec 2026, roughly forty requests inside an hour was enough.
 * A 429 is the site's own answer, not a signal to try harder - the pass stops there and the day is recorded as not
 * read, because knocking again is how an account or an IP gets a longer block.
 */
export class Throttled extends Error {
  constructor (url) { super(`throttled by ${url}`); this.name = 'Throttled' }
}

async function getJson (url, { pauseMs = Number(process.env.OTOBEAS_PAUSE_MS || 1200) } = {}) {
  const response = await fetch(url, { headers: HEADERS })
  if (response.status === 429) throw new Throttled(url)
  if (!response.ok) throw new Error(`${url} answered ${response.status}`)
  const body = await response.json()
  await sleep(pauseMs)
  return body
}

/** Every ordered city pair the marketplace lists, so a route Horus starts running tomorrow is not missed. */
export async function otobeasPairs () {
  const from = await getJson(`${API}/list/fromCity`)
  const cities = (Array.isArray(from) ? from : from?.data || []).map(c => c?.id).filter(id => Number.isSafeInteger(id))
  const pairs = []
  for (const a of cities) {
    let to = null
    try { to = await getJson(`${API}/list/toCity?from=${a}`) } catch (error) { if (error instanceof Throttled) throw error; continue }
    for (const city of Array.isArray(to) ? to : to?.data || []) {
      const b = city?.id
      if (Number.isSafeInteger(b) && b !== a) pairs.push([a, b])
    }
  }
  return pairs
}

/**
 * Read every pair for one day. Returns the rows and the read's own health: how many pairs answered, how many the
 * marketplace reported a provider error on, and whether anything threw. A pair that throws does not abort the read -
 * the rest still counts - but it makes the read `done: false`, which is what keeps the day's rows from being trusted.
 */
export async function readDay (date, { pairs = null } = {}) {
  const list = pairs || await otobeasPairs()
  const rows = []
  const providerErrors = []
  const failed = []
  let throttled = false
  for (const [a, b] of list) {
    const url = `${API}/search?from=${a}&to=${b}&travelDate=${date}&search_type=`
    try {
      const payload = await getJson(url)
      for (const error of Array.isArray(payload?.provider_errors) ? payload.provider_errors : []) providerErrors.push({ pair: `${a}-${b}`, ...error })
      rows.push(...horusRows(payload, { date, readAtIso: new Date().toISOString(), sourceUrl: url }))
    } catch (error) {
      if (error instanceof Throttled) { throttled = true; break }
      failed.push({ pair: `${a}-${b}`, error: String(error?.message || error) })
    }
  }
  // A throttled pass is a failed read, whatever it managed to collect before the block: the rows it did get are still
  // real rows for this day, but `done: false` says the day was not read whole.
  return { rows, providerErrors, failed, pairs: list.length, throttled, done: failed.length === 0 && !throttled }
}

/** The file names this operator's rows occupy for a day, so a re-read removes what it no longer reports. */
async function clearOperatorFiles (date) {
  const stamp = date.slice(5).replace('-', '')
  const prefix = `bus-${stamp}-${fileSlug(OPERATOR)}-`
  let names = []
  try { names = await readdir(PUBLIC_DIR) } catch { return 0 }
  let removed = 0
  for (const name of names) {
    if (name.startsWith(prefix) && name.endsWith('.json')) {
      await unlink(join(PUBLIC_DIR, name)).catch(() => {})
      removed += 1
    }
  }
  return removed
}

// The marketplace lists more than a hundred cities, so walking every pair is thousands of requests against a site that
// closes after about forty an hour. The daily run asks a handful instead: the line Horus is known to run (Cairo and
// Hurghada, both ways, seen on 28 and 31 Dec 2026), every pair today's files already hold for it, and a few of the
// lines a coach company from Cairo or Hurghada could plausibly open. A line found that way is in the day's files, so
// the next run asks it every time without anyone adding it here.
export const HORUS_LINES = ['1-3', '3-1']
const FROM_CAIRO = [2, 4, 5, 7, 19, 38, 42, 43, 44, 46, 49, 50, 59, 60, 61, 64]
const FROM_HURGHADA = [2, 5, 11, 22, 42, 43, 44, 61]
export const HORUS_CANDIDATES = [...FROM_CAIRO.flatMap(c => [`1-${c}`, `${c}-1`]), ...FROM_HURGHADA.flatMap(c => [`3-${c}`, `${c}-3`])]
export const EXPLORE_PER_RUN = 6

/** Known lines first, then the slice whose turn it is; `turn` moves by one every six hours. */
export function gentlePairs ({ held = [], turn = Math.floor(Date.now() / 21_600_000) } = {}) {
  const known = [...new Set([...HORUS_LINES, ...held])].slice(0, 14)
  const rest = HORUS_CANDIDATES.filter(pair => !known.includes(pair))
  const slices = Math.ceil(rest.length / EXPLORE_PER_RUN) || 1
  const at = (turn % slices) * EXPLORE_PER_RUN
  return [...known, ...rest.slice(at, at + EXPLORE_PER_RUN)].map(pair => pair.split('-').map(Number))
}

/** The pairs the Horus files on disk were read from, whatever day they are for. */
async function heldPairs () {
  const held = new Set()
  let names = []
  try { names = await readdir(PUBLIC_DIR) } catch { return [] }
  for (const name of names) {
    if (!name.includes(`-${fileSlug(OPERATOR)}-`) || !name.endsWith('.json')) continue
    try {
      for (const row of JSON.parse(await readFile(join(PUBLIC_DIR, name), 'utf8'))) {
        const m = /[?&]from=(\d+)&to=(\d+)/.exec(String(row?.dataSource || ''))
        if (m) held.add(`${m[1]}-${m[2]}`)
      }
    } catch {}
  }
  return [...held]
}

/** The pairs to read: an explicit --pairs list, then the cache, then a fresh walk of the city lists. */
async function pairsFor (override) {
  if (override) {
    return override.split(',').map(pair => pair.split('-').map(Number)).filter(p => p.length === 2 && p.every(Number.isSafeInteger))
  }
  try {
    const cached = JSON.parse(await readFile(PAIRS_CACHE, 'utf8'))
    if (Array.isArray(cached?.pairs) && cached.pairs.length) return cached.pairs
  } catch {}
  const pairs = await otobeasPairs()
  await writeFile(PAIRS_CACHE, JSON.stringify({ at: new Date().toISOString(), pairs }, null, 1) + '\n', 'utf8')
  return pairs
}

async function main () {
  const date = argOf('date') || todayCairo()
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`--date must be yyyy-mm-dd, got ${date}`)
  const index = JSON.parse(await readFile(PUBLIC_INDEX, 'utf8'))
  const set = index?.buses?.sets?.[date]
  if (!set) {
    // Refused, not created: a set that only Horus wrote would look like a day the pipeline read.
    console.log(JSON.stringify({ date, refused: 'no set for this date - the pipeline has not read it', wrote: false }, null, 2))
    return
  }
  const read = await readDay(date, { pairs: process.argv.includes('--gentle') ? gentlePairs({ held: await heldPairs() }) : await pairsFor(argOf('pairs')) })
  const byOrigin = new Map()
  for (const row of read.rows) {
    const key = row.originAr || row.origin
    if (!byOrigin.has(key)) byOrigin.set(key, [])
    byOrigin.get(key).push(row)
  }
  const before = { rows: set.rows ?? null, total: set.total ?? null, origins: (set.origins || []).length, horus: (set.origins || []).filter(o => o.operator === OPERATOR).length }
  const horusOriginsNow = (set.origins || []).filter(o => o.operator === OPERATOR).reduce((n, o) => n + (o.rows || 0), 0)
  const after = {
    rows: (before.rows ?? 0) - horusOriginsNow + read.rows.length,
    total: (before.total ?? 0) - horusOriginsNow + read.rows.length,
    origins: before.origins - before.horus + byOrigin.size
  }
  const report = {
    date,
    pairs: read.pairs,
    failedPairs: read.failed.length,
    throttled: read.throttled === true,
    providerErrors: read.providerErrors.length,
    done: read.done,
    rows: read.rows.length,
    origins: [...byOrigin.keys()],
    before,
    after,
    delta: { rows: read.rows.length - horusOriginsNow },
    wrote: false
  }
  if (!write) {
    console.log(JSON.stringify(report, null, 2))
    return
  }
  const removed = await clearOperatorFiles(date)
  await mkdir(PUBLIC_DIR, { recursive: true })
  const origins = []
  let n = 0
  for (const [origin, list] of byOrigin) {
    n += 1
    const file = webChunkName('bus', date, OPERATOR, n)
    const body = JSON.stringify(list, null, 1) + '\n'
    await writeFile(join(PUBLIC_DIR, file), body, 'utf8')
    origins.push({ origin, file, rows: list.length, operator: OPERATOR, sha256: createHash('sha256').update(body).digest('hex') })
  }
  // These rows were read after the day's own read finished, so the finish moves with them: a day cannot say it was done
  // reading before its newest source answered. A day with no finish yet stays without one.
  const wroteAt = new Date().toISOString()
  mergeWebSet(index, 'bus', date, origins, wroteAt, { replaceOperator: OPERATOR, readFinishedAt: set.readFinishedAt ? wroteAt : '' })
  index.meta.sources = index.meta.sources || {}
  index.meta.sources[date] = index.meta.sources[date] || {}
  // The read's health is recorded whether it worked or not: `done: false` is what stops a quiet three-day gap, and
  // provider errors are the marketplace telling us a company did not answer - not that it runs nothing.
  index.meta.sources[date].otobeas = {
    rows: read.rows.length,
    at: wroteAt,
    done: read.done,
    operator: OPERATOR,
    pairs: read.pairs,
    ...(read.throttled ? { throttled: true } : {}),
    ...(read.failed.length ? { failedPairs: read.failed.slice(0, 5) } : {}),
    ...(read.providerErrors.length ? { providerErrors: read.providerErrors.slice(0, 10) } : {}),
    source: OTOBEAS_SOURCE
  }
  // One day, one record: the dated copy is restated from the set, as the main writer does.
  syncDayCopies(index)
  if (set.readFinishedAt && !(Date.parse(index.meta.readFinishedAt) > Date.parse(wroteAt))) index.meta.readFinishedAt = wroteAt
  await writeFile(PUBLIC_INDEX, JSON.stringify(index, null, 1) + '\n', 'utf8')
  console.log(JSON.stringify({ ...report, wrote: true, filesRemoved: removed, filesWritten: origins.length }, null, 2))
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main()
