// Refreshes the web transport snapshot: one read, the site's shape only.
//
// The read itself lives in scripts/transport-fetch.mjs (bus operators' own public endpoints and ENR for the trains).
// That script writes two shapes in one pass: the app's assets and the site's public/data. This job wants the site's
// shape only, so the app shape is pointed at the runner's temp directory and never reaches the repository.
//
// A refusal from any operator stops that source for the run and is reported, never retried; the check step
// (scripts/check-transport-snapshot.mjs) then decides whether what came back is publishable.
//
// Usage: node scripts/refresh-transport-prices.mjs [--date YYYY-MM-DD] [--dry-run] [--limit N] [--pace MS]
import { existsSync, readFileSync } from 'node:fs'
import { execFileSync, spawn } from 'node:child_process'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { cairoTomorrow } from './transport-date.mjs'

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

// A day already read is not read again: the set the index holds for that date is compared with the widest set it
// holds, and only a day as wide as the best day counts as done. --force reads it anyway.
const indexPath = path.join(root, 'public', 'data', 'transport-prices.index.json')
if (!flag('force') && existsSync(indexPath)) {
  try {
    const index = JSON.parse(readFileSync(indexPath, 'utf8'))
    const sets = index?.buses?.sets
    const today = !Array.isArray(sets) && sets && typeof sets === 'object' ? sets[date] : null
    if (today) {
      // The reference is the stored baseline's assets, not the widest day in the window: with a two-day window the
      // widest day IS the one being judged once the wider day leaves, and the day was declared done on its own
      // strength (25 Dec 2026, scripts/dayBaseline.mjs). 26 Dec gets re-read when the 11 missing origins land.
      const stored = index?.meta?.busesBaseline
      const widest = Number(stored?.assets) > 0
        ? Number(stored.assets)
        : Math.max(...Object.values(sets).map(set => Number(set?.origins?.length ?? set?.total) || 0))
      const mine = Number(today?.origins?.length ?? today?.total) || 0
      if (mine >= widest) {
        console.log(`::notice::${date} is already read (${mine} origins, the widest day in the index); nothing to fetch.`)
        process.exit(0)
      }
      console.log(`${date} is in the index with ${mine} origins against ${widest} on the widest day; reading it again.`)
    }
  } catch (error) {
    console.error(`::warning::could not read ${indexPath}: ${error.message}`)
  }
}

// The trains are NOT read here. They have their own path: meta.sets.trainsByDate is built by the transport agent's
// per-train shape, and this script's per-pair train rows are refused by writeWebShape while that shape exists. Run
// 50558026410 spent 70+ minutes reading ENR for a write that was skipped, and would have hit the job's ceiling doing
// it (Ahmed, 20 Dec 2026: a run that sits for 70 minutes reading something it throws away is worse than one that
// does not read it). --trains is still accepted by the fetcher for a manual run; the daily job is the buses.
const args = [fetcher, '--date', date, '--out', appOut, '--web-out', path.join(root, 'public', 'data'), '--pace', arg('pace', '250')]
if (flag('trains')) args.push('--trains')
if (arg('limit', '')) args.push('--limit', arg('limit', ''))
// --force re-reads a day the index already holds, including the operators it holds a mark for.
if (flag('force')) args.push('--force')
if (flag('dry-run')) args.push('--dry-run')
// The read writes a checkpoint after every operator. The job's own commit step runs at the end, so without this a job
// killed at the ceiling loses everything it read - the checkpoints only existed in the runner's working tree.
if (!flag('trains')) {
  console.log('::notice::القطارات بتتقرأ من مسار منفصل — الرن ده مسؤول عن الباصات بس')
}
const checkpointFile = path.join(os.tmpdir(), `rafeeq-transport-checkpoint-${process.pid}.json`)
const commitCheckpoint = () => {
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
const child = spawn(process.execPath, args, { cwd: root, env: { ...process.env, RAFEEQ_CHECKPOINT_FILE: checkpointFile }, stdio: ['ignore', 'pipe', 'pipe'] })
let stdout = ''
let stderr = ''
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
const exitCode = await new Promise((resolve) => child.on('close', resolve))
clearInterval(timer)
if (exitCode !== 0) {
  console.error('::error::the read failed')
  console.error(stdout.trim())
  console.error(stderr.trim())
  process.exit(1)
}
console.log(stdout.trim())
