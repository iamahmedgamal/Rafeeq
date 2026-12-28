// A snapshot about to be published never drops a day main already publishes.
//
// 28 Dec 2026 (main, after the 28 December repair died at the job ceiling): the checkpoint and the publish both worked
// from the tree the run started with, and the read prunes a day that has passed, so a run for 28 December carried 28
// and dropped 27 - and the publish step refused the whole snapshot ("a day would disappear"). Two rules were fighting:
// a past day is pruned, and a published day must not vanish. This settles it in one place: whatever day main publishes
// stays in the snapshot, and the day this run read is the only one that changes.
//
// It reads main's own index through git, so it needs no network and no token, and it is pure enough to test: the merge
// is a function of two documents.
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const KINDS = ['buses', 'trains']

/** The merged document: main's days, with every day the snapshot already carries winning over main's copy. */
export function mergeDays(mainIndex, snapshot) {
  const out = JSON.parse(JSON.stringify(snapshot))
  const added = []
  for (const kind of KINDS) {
    const mainSets = mainIndex?.[kind]?.sets || {}
    out[kind] = out[kind] || {}
    out[kind].sets = out[kind].sets || {}
    for (const [day, set] of Object.entries(mainSets)) {
      if (out[kind].sets[day]) continue
      out[kind].sets[day] = set
      added.push(`${kind} ${day}`)
    }
    const days = Object.keys(out[kind].sets).sort()
    out[kind].dates = days
    if (Number.isFinite(Number(out[kind].total)) || days.length) {
      out[kind].total = days.reduce((n, day) => n + (Number(out[kind].sets[day]?.rows) || 0), 0)
    }
    // The per-day figures the check compares against the sets: a day copied from main needs its own entry, or the
    // snapshot says one thing in the set and another in meta.
    const mainMeta = mainIndex?.meta?.sets?.[kind === 'buses' ? 'busesByDate' : 'trainsByDate'] || {}
    if (mainMeta && Object.keys(mainMeta).length) {
      out.meta = out.meta || {}
      out.meta.sets = out.meta.sets || {}
      const key = kind === 'buses' ? 'busesByDate' : 'trainsByDate'
      out.meta.sets[key] = out.meta.sets[key] || {}
      for (const [day, entry] of Object.entries(mainMeta)) {
        if (!out.meta.sets[key][day]) out.meta.sets[key][day] = entry
      }
    }
  }
  return { index: out, added }
}

export function mergeMainDaysIntoSnapshot({ root, read = readFileSync, write = writeFileSync, git = execFileSync } = {}) {
  const indexPath = path.join(root, 'public/data/transport-prices.index.json')
  let snapshot
  try {
    snapshot = JSON.parse(read(indexPath, 'utf8'))
  } catch (error) {
    throw new Error(`the snapshot index cannot be read (${error.message}), so the days main publishes cannot be kept`)
  }
  let mainIndex
  try {
    mainIndex = JSON.parse(git('git', ['show', 'origin/main:public/data/transport-prices.index.json'], { cwd: root, encoding: 'utf8' }))
  } catch {
    // No origin/main in this checkout: nothing to keep, and saying so is better than failing a read over it.
    return { added: [], skipped: 'origin/main is not fetched in this checkout' }
  }
  const { index, added } = mergeDays(mainIndex, snapshot)
  if (!added.length) return { added: [] }
  write(indexPath, JSON.stringify(index, null, 1) + '\n')
  return { added }
}

const isMain = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href
if (isMain) {
  const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
  const result = mergeMainDaysIntoSnapshot({ root })
  if (result.skipped) console.log(`::notice::${result.skipped}`)
  else if (!result.added.length) console.log('every day main publishes is already in the snapshot')
  else console.log(`kept ${result.added.length} day(s) main publishes: ${result.added.join(', ')}`)
}
