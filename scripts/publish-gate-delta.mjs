// The publish gate judges the change, not a state that is already published.
//
// 29 Dec 2026 (main): main's own index fails its own gate with three problems on 2026-12-28 (a bus set with `rows: null`
// beside a record of 996, and a read window its own source marks contradict). The publish step re-runs the whole gate on
// the tree it is about to push, that tree carries main's day, so those three problems would refuse every future publish -
// a gate that re-judges yesterday blocks today and calls it safety.
//
// So the publish compares two runs of the same check: main's published data, and the snapshot. Only a problem the
// snapshot ADDS stops the push. A problem already on main is main's to fix, separately, and it does not grow here.
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const CHECK = path.join(here, 'check-transport-snapshot.mjs')

const arg = (name, fallback = '') => {
  const at = process.argv.indexOf(`--${name}`)
  return at > -1 && process.argv[at + 1] ? process.argv[at + 1] : fallback
}

const mainDir = arg('main-dir')
const snapshot = arg('snapshot', 'public/data/transport-prices.index.json')
const against = arg('against', '')
if (!mainDir) {
  console.error('::error::publish-gate-delta needs --main-dir: main\'s public/data extracted from origin/main')
  process.exit(2)
}

/** Run the check and read its problems, whether it exits 0 or 1. */
function problemsOf(indexPath, extra = []) {
  let stdout = ''
  try {
    stdout = execFileSync(process.execPath, [CHECK, '--json', ...extra], {
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, TRANSPORT_INDEX: indexPath },
    })
  } catch (error) {
    stdout = String(error?.stdout || '')
    if (!stdout.trim()) throw new Error(`the check printed nothing for ${indexPath}: ${String(error?.stderr || error)}`)
  }
  const line = stdout.trim().split('\n').reverse().find((row) => row.startsWith('{'))
  if (!line) throw new Error(`the check printed no JSON for ${indexPath}`)
  return JSON.parse(line).problems || []
}

const mainProblems = problemsOf(path.join(mainDir, 'public/data/transport-prices.index.json'))
const snapshotProblems = problemsOf(snapshot, against ? ['--against', against] : [])

const known = new Set(mainProblems)
const added = snapshotProblems.filter((problem) => !known.has(problem))
if (added.length) {
  for (const problem of added.slice(0, 20)) console.error(`::error title=transport publish::${problem}`)
  if (added.length > 20) console.error(`::error title=transport publish::and ${added.length - 20} more new problems, see the log`)
  process.exit(1)
}
console.log(`the snapshot adds no problem: ${mainProblems.length} already on main, ${snapshotProblems.length} in the snapshot`)
