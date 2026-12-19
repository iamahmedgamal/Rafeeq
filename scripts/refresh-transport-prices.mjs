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
import { execFileSync } from 'node:child_process'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const fetcher = path.join(root, 'scripts/transport-fetch.mjs')
const arg = (name, fallback) => {
  const at = process.argv.indexOf(`--${name}`)
  return at > -1 && process.argv[at + 1] ? process.argv[at + 1] : fallback
}
const flag = name => process.argv.includes(`--${name}`)

// The day the read is for: today in Cairo. A traveller looks for today's trip first, so a job that always reads
// tomorrow fills a day nobody is on yet and leaves today empty. Each run adds its own day, and the days accumulate.
const cairoToday = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' })
const date = arg('date', cairoToday())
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
      const widest = Math.max(...Object.values(sets).map(set => Number(set?.origins?.length ?? set?.total) || 0))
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

const args = [fetcher, '--date', date, '--out', appOut, '--web-out', path.join(root, 'public', 'data'), '--pace', arg('pace', '250')]
if (arg('limit', '')) args.push('--limit', arg('limit', ''))
// --force re-reads a day the index already holds, including the operators it holds a mark for.
if (flag('force')) args.push('--force')
if (flag('dry-run')) args.push('--dry-run')
try {
  const output = execFileSync(process.execPath, args, { cwd: root, encoding: 'utf8' })
  console.log(output.trim())
} catch (error) {
  console.error('::error::the read failed')
  console.error(String(error?.stdout || '').trim())
  console.error(String(error?.stderr || '').trim())
  process.exit(1)
}
