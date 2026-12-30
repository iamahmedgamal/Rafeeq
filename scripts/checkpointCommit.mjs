// The checkpoint commit: it keeps every day main publishes, and it refuses to push a tree that drops one.
//
// 29 Dec 2026: the keep was written as `mergeMainDaysIntoSnapshot({ root, readDay: args.date })` in a script where
// `args` does not exist - the argument is `date`. Every checkpoint threw a ReferenceError, the catch around it turned
// that into a `::warning::`, and the checkpoint went out anyway, built from the read's own web shape: one day, no
// trains. The branch lost 2026-12-27, 2026-12-28 and both train sets at the first checkpoint of the 04:32 read, and
// every run that resumed from it started from an index with one day and no trains (the snapshot gate then named 256
// problems: `meta.sets.trains.travelDate is missing` and 236 orphan `bus-1227-*` files). The catch existed so a failed
// checkpoint could never kill a read. It worked so well that the branch was quietly broken for an hour.
//
// So the keep is not best effort any more, and it is not trusted on its own: the tree about to be pushed is compared
// with main's own index, and a checkpoint that would drop a day main publishes is not pushed at all. The branch keeps
// its last good state, the next checkpoint (about five minutes later) tries again, and the run is red with the reason
// in it instead of green with a hole in it.
import { execFileSync } from 'node:child_process'

import { mergeMainDaysIntoSnapshot, daysMainPublishes, daysMissingFrom } from './merge-main-days.mjs'
import { keepBranchDays } from './keep-branch-days.mjs'

const INDEX = 'public/data/transport-prices.index.json'

function jsonOf(git, root, spec) {
  try {
    return JSON.parse(git('git', ['show', spec], { cwd: root, encoding: 'utf8', maxBuffer: 128 * 1024 * 1024 }))
  } catch {
    return null
  }
}

/**
 * Commit the read's checkpoint onto `transport-data`, or say why not.
 *
 * `readDay` is the day the read is for, and it is required: a checkpoint that does not know which day it read cannot
 * tell that day apart from the ones main publishes, so it would treat its own day as a day to keep from main. The
 * undefined-identifier bug above arrived as exactly that shape.
 *
 * Returns `{ committed, reason?, added?, restored? }`. Nothing here exits the read: the caller keeps reading, and the
 * next checkpoint tries again.
 */
export function commitCheckpoint({
  root,
  readDay,
  git = execFileSync,
  log = console,
  merge = mergeMainDaysIntoSnapshot,
  mainDays = daysMainPublishes,
  missingDays = daysMissingFrom,
  keepBranch = keepBranchDays,
} = {}) {
  const fail = (reason, line) => {
    log.error(`::error::${line}`)
    return { committed: false, reason }
  }

  if (!readDay) {
    return fail('no-read-day', 'the checkpoint has no day to read, so it cannot tell its own day from the days main publishes. Not pushed: the branch keeps its last good state.')
  }

  let kept
  try {
    kept = merge({ root, readDay })
  } catch (cause) {
    return fail('keep-failed', `the checkpoint could not keep the days main publishes (${String(cause?.message || cause)}). Not pushed: the branch keeps the last checkpoint that did keep them, and the next one tries again.`)
  }
  if (kept?.added?.length) log.log(`::notice::checkpoint keeps ${kept.added.length} day(s) main publishes: ${kept.added.join(', ')}`)
  if (kept?.restored?.length) log.log(`::notice::checkpoint restores ${kept.restored.length} day(s) that had lost their rows: ${kept.restored.join(', ')}`)

  try {
    git('git', ['config', 'user.name'], { cwd: root, stdio: 'ignore' })
  } catch {
    git('git', ['config', 'user.name', 'rafeeq transport'], { cwd: root })
    git('git', ['config', 'user.email', 'transport@rafeeq.local'], { cwd: root })
  }

  git('git', ['add', INDEX, 'public/data/transportPrices'], { cwd: root })
  let changed = true
  try {
    git('git', ['diff', '--cached', '--quiet'], { cwd: root })
    changed = false
  } catch {
    changed = true
  }
  if (!changed) return { committed: false, reason: 'unchanged' }

  // The guard, before the push rather than after it: whatever the keep believes, the tree that would land on the branch
  // is compared with main's index. A checkpoint is a snapshot of one read, and a snapshot that no longer holds a day
  // main serves is a resume that starts from a hole.
  const mainIndex = jsonOf(git, root, `origin/main:${INDEX}`)
  const staged = jsonOf(git, root, `:${INDEX}`)
  if (mainIndex && staged) {
    const missing = missingDays(mainIndex, staged)
    if (missing.length) {
      try { git('git', ['reset'], { cwd: root, stdio: 'ignore' }) } catch { /* nothing staged to unstage */ }
      return fail('drops-day', `the checkpoint does not hold ${missing.join(', ')}, which main publishes. Not pushed: a day would disappear from the branch.`)
    }
    log.log(`::notice::every day on main is in the checkpoint (${mainDays(mainIndex).size} checked)`)
  }

  // A day that was read but not published yet lives only on the branch, and the push below replaces the branch
  // (30 Dec 2026: 2026-12-31 was lost this way). If it cannot be kept, the branch keeps its last good state.
  try {
    const { kept: own } = keepBranch({ root, git })
    if (own.length) log.log(`::notice::checkpoint keeps ${own.length} unpublished day(s) only the branch holds: ${own.join(', ')}`)
  } catch (cause) {
    try { git('git', ['reset'], { cwd: root, stdio: 'ignore' }) } catch { /* nothing staged to unstage */ }
    return fail('keep-branch-failed', `the checkpoint could not keep the unpublished days transport-data holds (${String(cause?.message || cause)}). Not pushed: a day would disappear from the branch.`)
  }

  git('git', ['commit', '-m', `transport: checkpoint ${readDay}, read ${new Date().toISOString().slice(0, 10)}`], { cwd: root, stdio: 'ignore' })
  // The branch stays one reviewable snapshot: each checkpoint replaces the previous one instead of stacking.
  git('git', ['push', '--force', 'origin', 'HEAD:refs/heads/transport-data'], { cwd: root, stdio: 'ignore' })
  return { committed: true, added: kept?.added || [], restored: kept?.restored || [] }
}
