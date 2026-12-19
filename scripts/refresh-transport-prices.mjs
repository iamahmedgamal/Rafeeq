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
import { existsSync } from 'node:fs'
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

// The travel day the fares are for: tomorrow in Cairo, because an operator publishing today's departures early in the
// morning is still publishing. The read is dated by the fetcher itself.
const cairoTomorrow = () => new Date(Date.now() + 86400000).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' })
const date = arg('date', cairoTomorrow())
const appOut = path.join(os.tmpdir(), 'rafeeq-app-transport-assets')

if (!existsSync(fetcher)) {
  console.error('::error::scripts/transport-fetch.mjs is missing, so there is no read to make.')
  console.error('A refresh with no fetcher would either publish yesterday again or publish a guess.')
  process.exit(2)
}

const args = [fetcher, '--date', date, '--out', appOut, '--web-out', path.join(root, 'public', 'data'), '--pace', arg('pace', '250')]
if (arg('limit', '')) args.push('--limit', arg('limit', ''))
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
