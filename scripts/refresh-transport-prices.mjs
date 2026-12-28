// Refreshes the web transport snapshot: one read, the site's shape only.
//
// The read itself lives in scripts/transport-fetch.mjs (bus operators' own public endpoints and ENR for the trains).
// That script writes two shapes in one pass: the app's assets and the site's public/data. This job wants the site's
// shape only, so the app shape is pointed at the runner's temp directory and never reaches the repository.
//
// A refusal from any operator stops that source for the run and is reported, never retried; the check step
// (scripts/check-transport-snapshot.mjs) then decides whether what came back is publishable.
//
// Usage: node scripts/refresh-transport-prices.mjs [--date YYYY-MM-DD] [--dry-run] [--limit N] [--pace MS] [--origins a,b] [--read-kind core|tail]
import { existsSync, readFileSync } from 'node:fs'
import { execFileSync, spawn } from 'node:child_process'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { cairoTomorrow } from './transport-date.mjs'
import { BUS_ASSETS_FLOOR } from './dayBaseline.mjs'
import { planReadDays, assetsOf, assetsTarget } from './readPlan.mjs'
import { mergeMainDaysIntoSnapshot } from './merge-main-days.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const fetcher = path.join(root, 'scripts/transport-fetch.mjs')
const arg = (name, fallback) => {
  const at = process.argv.indexOf(`--${name}`)
  return at > -1 && process.argv[at + 1] ? process.argv[at + 1] : fallback
}
const flag = name => process.argv.includes(`--${name}`)

// The day the read is for: TOMORROW in Cairo, published as tomorrow's set. The rule and its reason live in
// scripts/transport-date.mjs.
const date = arg('date', cairoTomorrow())
const appOut = path.join(os.tmpdir(), 'rafeeq-app-transport-assets')

if (!existsSync(fetcher)) {
  console.error('::error::scripts/transport-fetch.mjs is missing, so there is no read to make.')
  console.error('A refresh with no fetcher would either publish yesterday again or publish a guess.')
  process.exit(2)
}

// Which days this run reads: tomorrow, plus any day the index already carries with fewer assets than the baseline.
//
// A day that came back short stays short forever otherwise: the read is always "tomorrow in Cairo", so 26 December was
// read once, published at 538 rows over 66 origins, and the next run would have read 27 December and left it there
// (25 Dec 2026). At most two extra days, because a read takes about 75 minutes and the window is not open-ended.
const MAX_EXTRA_DAYS = 2
const indexPath = path.join(root, 'public', 'data', 'transport-prices.index.json')

function readIndex() {
  try { return JSON.parse(readFileSync(indexPath, 'utf8')) } catch (error) {
    console.error(`::warning::could not read ${indexPath}: ${error.message}`)
    return null
  }
}

const index = flag('force') ? null : readIndex()
const planned = arg('date', '') ? [date] : planReadDays({ tomorrow: date, index })
if (planned.length > 1) {
  console.log(`::notice::this run reads ${planned.join(', ')} - the extra day(s) came back short of ${assetsTarget(index)} assets`)
}

// The trains are NOT read here. They have their own path: meta.sets.trainsByDate is built by the transport agent's
// per-train shape, and this script's per-pair train rows are refused by writeWebShape while that shape exists. Run
// 50558026410 spent 70+ minutes reading ENR for a write that was skipped, and would have hit the job's ceiling doing
// it (Ahmed, 20 Dec 2026: a run that sits for 70 minutes reading something it throws away is worse than one that
// does not read it). --trains is still accepted by the fetcher for a manual run; the daily job is the buses.
// The read writes a checkpoint after every operator. The job's own commit step runs at the end, so without this a job
// killed at the ceiling loses everything it read - the checkpoints only existed in the runner's working tree.
if (!flag('trains')) {
  console.log('::notice::القطارات بتتقرأ من مسار منفصل — الرن ده مسؤول عن الباصات بس')
}
const checkpointFile = path.join(os.tmpdir(), `rafeeq-transport-checkpoint-${process.pid}.json`)
const commitCheckpoint = () => {
  // 28 Dec 2026 (main): a checkpoint keeps every day main publishes. The read prunes a day that has passed, and the
  // publish step refuses a snapshot that drops one, so without this a repair for today could never be published.
  try {
    const kept = mergeMainDaysIntoSnapshot({ root, readDay: args.date })
    if (kept.added?.length) console.log(`::notice::checkpoint keeps ${kept.added.length} day(s) main publishes: ${kept.added.join(', ')}`)
  } catch (error) {
    console.error(`::warning::could not keep main's days in the checkpoint: ${String(error?.message || error)}`)
  }
  try {
    execFileSync('git', ['config', 'user.name'], { cwd: root, stdio: 'ignore' })
  } catch {
    execFileSync('git', ['config', 'user.name', 'rafeeq transport'], { cwd: root })
    execFileSync('git', ['config', 'user.email', 'transport@rafeeq.local'], { cwd: root })
  }
  execFileSync('git', ['add', 'public/data/transport-prices.index.json', 'public/data/transportPrices'], { cwd: root })
  const changed = (() => {
    try { execFileSync('git', ['diff', '--cached', '--quiet'], { cwd: root }); return false } catch { return true }
  })()
  if (!changed) return false
  execFileSync('git', ['commit', '-m', `transport: checkpoint ${date}, read ${new Date().toISOString().slice(0, 10)}`], { cwd: root, stdio: 'ignore' })
  // The branch stays one reviewable snapshot: each checkpoint replaces the previous one instead of stacking.
  execFileSync('git', ['push', '--force', 'origin', 'HEAD:refs/heads/transport-data'], { cwd: root, stdio: 'ignore' })
  return true
}

let lastCheckpoint = ''
let stdout = ''
let stderr = ''

/** Read one day. Returns the fetcher's exit code. */
async function readDay(day) {
  const args = [fetcher, '--date', day, '--out', appOut, '--web-out', path.join(root, 'public', 'data'), '--pace', arg('pace', '250')]
  // A targeted pass forwards the operator and origin filters, so a short day can be topped up without re-reading
  // every operator's whole network. Absent means the normal full read.
  if (arg('operators', '')) args.push('--operators', arg('operators', ''))
  if (arg('origins', '')) args.push('--origins', arg('origins', ''))
  // core | tail: the nightly read is the core the day is judged on; the weekly tail pass says so, and its rows are
  // marked so they can never stand in for a core station (main, 27 Dec 2026).
  if (arg('read-kind', '')) args.push('--read-kind', arg('read-kind', ''))
  if (flag('trains')) args.push('--trains')
  if (arg('limit', '')) args.push('--limit', arg('limit', ''))
  // --force re-reads a day the index already holds, including the operators it holds a mark for.
  if (flag('force')) args.push('--force')
  if (flag('dry-run')) args.push('--dry-run')
  const child = spawn(process.execPath, args, { cwd: root, env: { ...process.env, RAFEEQ_CHECKPOINT_FILE: checkpointFile }, stdio: ['ignore', 'pipe', 'pipe'] })
  child.stdout.on('data', (d) => { stdout += d })
  child.stderr.on('data', (d) => { stderr += d })
  const timer = setInterval(() => {
    let mark = ''
    try { mark = readFileSync(checkpointFile, 'utf8') } catch { return }
    if (!mark || mark === lastCheckpoint) return
    lastCheckpoint = mark
    try {
      if (commitCheckpoint()) console.log(`::notice::checkpoint committed (${mark.trim()})`)
    } catch (error) {
      // A failed checkpoint commit is reported and the read carries on: the next one tries again.
      console.error(`::warning::checkpoint commit failed: ${String(error?.message || error)}`)
    }
  }, 10_000)
  const code = await new Promise((resolve) => child.on('close', resolve))
  clearInterval(timer)
  return code
}

let exitCode = 0
// A day the index already publishes is not read again, and that rule has to cover the TRAINS too (27 Dec 2026: the new
// trains clock dispatched at 13:51Z, the skip only looked at the bus sets, so it re-read 2026-12-28 - a day published at
// 11:22Z - and ENR answers fewer rows the second time, because the departures that sold out are gone. The chunks were
// rewritten shorter than the set that describes them and the snapshot gate stopped the publish: main kept the good day,
// and the run was a wasted hour of someone else's server.
const trainsOnly = flag('trains')
const alreadyRead = (day) => trainsOnly
  ? !!(index?.trains?.sets?.[day] || index?.meta?.sets?.trainsByDate?.[day])
  : !!(index?.buses?.sets?.[day] && assetsOf(index.buses.sets[day]) >= assetsTarget(index))
for (const day of planned) {
  if (!flag('force') && alreadyRead(day)) {
    console.log(trainsOnly
      ? `::notice::${day} already carries a train set; nothing to fetch (force to re-read).`
      : `::notice::${day} is already read (${assetsOf(index.buses.sets[day])} origins, the target is ${assetsTarget(index)}); nothing to fetch.`)
    continue
  }
  if (planned.length > 1) console.log(`::notice::reading ${day}`)
  exitCode = await readDay(day)
  if (exitCode !== 0) break
}
if (exitCode !== 0) {
  console.error('::error::the read failed')
  console.error(stdout.trim())
  console.error(stderr.trim())
  process.exit(1)
}
console.log(stdout.trim())
