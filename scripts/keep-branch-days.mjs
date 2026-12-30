// A commit on transport-data never drops a day that only transport-data holds.
//
// 30 Dec 2026, measured on the branch: the read of 2026-12-31 finished at 15:40Z with 679 bus rows and could not be
// published yet, because 2026-12-30 was still missing on main. It was kept on transport-data (c5a8274e). Twenty minutes
// later the run for 2026-12-30 started from main's tree - its day was not in the checkpoint, so there was nothing to
// resume - and its first checkpoint was force-pushed over the branch. The keep rule protects the days MAIN publishes;
// 31 was on neither main nor that run's tree, so ninety minutes of reading disappeared and nothing said so.
//
// This works on the git index only, after the caller has staged its files: the working tree is what the run publishes
// to main, and a day kept for later must not slip into that publish. A day before today in Cairo is not kept: nobody
// can travel on it, and the branch would only grow.
import { execFileSync } from 'node:child_process'

import { mergeDays, filesOfDays } from './merge-main-days.mjs'

const INDEX = 'public/data/transport-prices.index.json'
const BRANCH = 'refs/remotes/origin/transport-data'
const MAX = 128 * 1024 * 1024
const KINDS = ['buses', 'trains']

export const cairoToday = (now = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)

/** The `kind day` entries the branch holds, from today on, that the staged index does not hold at all. */
export function daysOnlyOnBranch(branchIndex, staged, today) {
  const out = []
  for (const kind of KINDS) {
    for (const day of Object.keys(branchIndex?.[kind]?.sets || {}).sort()) {
      if (day >= today && !staged?.[kind]?.sets?.[day]) out.push(`${kind} ${day}`)
    }
  }
  return out
}

/** Only the named days of a document, so the merge cannot touch any other day. */
function onlyDays(index, entries) {
  const pick = (kind, from) => Object.fromEntries(Object.entries(from || {}).filter(([day]) => entries.includes(`${kind} ${day}`)))
  return {
    buses: { sets: pick('buses', index?.buses?.sets) },
    trains: { sets: pick('trains', index?.trains?.sets) },
    meta: { sets: { busesByDate: pick('buses', index?.meta?.sets?.busesByDate), trainsByDate: pick('trains', index?.meta?.sets?.trainsByDate) } },
  }
}

/** Put the branch's own unpublished days into the staged tree. Returns the days it kept. */
export function keepBranchDays({ root, today = cairoToday(), git = execFileSync } = {}) {
  const run = (args, options = {}) => git('git', args, { cwd: root, encoding: 'utf8', maxBuffer: MAX, ...options })
  const remote = run(['ls-remote', '--heads', 'origin', 'transport-data'])
  if (!remote.trim()) return { kept: [] }
  run(['fetch', '-q', 'origin', `+refs/heads/transport-data:${BRANCH}`])

  const branchIndex = JSON.parse(run(['show', `${BRANCH}:${INDEX}`]))
  const staged = JSON.parse(run(['show', `:${INDEX}`]))
  const kept = daysOnlyOnBranch(branchIndex, staged, today)
  if (!kept.length) return { kept }

  const only = onlyDays(branchIndex, kept)
  const { index } = mergeDays(only, staged)
  const files = new Set(filesOfDays(only, kept))
  const entries = run(['ls-tree', '-r', BRANCH, '--', 'public/data/transportPrices'])
    .split('\n')
    .filter((line) => files.has(line.split('\t')[1]))
  if (entries.length !== files.size) {
    throw new Error(`transport-data names ${files.size} chunk file(s) for ${kept.join(', ')} and holds ${entries.length}`)
  }
  const blob = run(['hash-object', '-w', '--stdin'], { input: JSON.stringify(index, null, 1) + '\n' }).trim()
  const lines = entries.map((line) => line.replace(/^(\d+) blob ([0-9a-f]+)\t/, '$1 $2\t'))
  run(['update-index', '--add', '--index-info'], { input: [...lines, `100644 ${blob}\t${INDEX}`].join('\n') + '\n' })
  return { kept, files: files.size }
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const { kept } = keepBranchDays({ root: process.cwd() })
  console.log(kept.length ? `::notice::kept ${kept.length} unpublished day(s) only transport-data holds: ${kept.join(', ')}` : 'transport-data holds no unpublished day this commit would drop')
}
