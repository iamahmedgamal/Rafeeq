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

/**
 * The merged document: main's days, with the day this run read winning over main's copy.
 *
 * `readDay` is the day the read was for. Every other day main carries stays exactly as main has it, because the only
 * day a run may change is the one it read. Without `readDay` the merge only fills days the snapshot is missing, which
 * is what it did before 28 Dec 2026 - see the note on `restored` below.
 */
export function mergeDays(mainIndex, snapshot, { readDay = '' } = {}) {
  const out = JSON.parse(JSON.stringify(snapshot))
  const added = []
  const restored = []
  const rowsOf = (set) => Number(set?.rows ?? set?.total) || 0
  for (const kind of KINDS) {
    const mainSets = mainIndex?.[kind]?.sets || {}
    out[kind] = out[kind] || {}
    out[kind].sets = out[kind].sets || {}
    for (const [day, set] of Object.entries(mainSets)) {
      const ours = out[kind].sets[day]
      if (!ours) {
        out[kind].sets[day] = set
        added.push(`${kind} ${day}`)
        continue
      }
      // 28 Dec 2026: the day was not missing, it was there with nothing in it. The read prunes a day that has passed
      // and the sync rebuilds the bundle from the day's own files, so 27 came back as an empty record and 28 came back
      // without the rows a writer had put straight into the index. `added` never fired for either, and the publish was
      // refused for a day that had lost its rows rather than its key. A day main publishes keeps main's numbers unless
      // it is the day this run read.
      if (readDay && day === readDay) continue
      if (readDay && rowsOf(set) > rowsOf(ours)) {
        out[kind].sets[day] = set
        restored.push(`${kind} ${day} (${rowsOf(ours)} -> ${rowsOf(set)})`)
      }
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
        // A restored day brings its record with it: leaving the snapshot's own empty entry in place would say one
        // thing in the set and another in meta, which is the drift this block exists to stop.
        const restoredHere = restored.some((line) => line.startsWith(`${kind} ${day} `))
        if (!out.meta.sets[key][day] || restoredHere) out.meta.sets[key][day] = entry
      }
    }
  }
  // 29 Dec 2026 (main): the read's own shape carries no train set, so the scalars were written blank (`travelDateTrains:
  // ""`, and a header naming nothing) BEFORE this merge put the train days back - and the gate then refused the day for
  // a header that named no day at all. Restoring a day has to restore the header that names it: a blank scalar, or one
  // naming a day the document no longer carries, takes the newest present day's own record. A valid scalar is never
  // touched, and no set is invented: the values come from the dated record that is already there.
  const restoreOpening = (kind, datedKey, scalarKey, fetchedKey) => {
    const dated = out.meta?.sets?.[datedKey] || {}
    const present = Object.keys(dated).sort()
    const newest = present[present.length - 1] || ''
    if (!newest) return
    const set = dated[newest] || {}
    const named = String(out.meta?.[scalarKey] || '')
    out.meta = out.meta || {}
    if (!named || !present.includes(named)) {
      out.meta[scalarKey] = newest
      if (fetchedKey && set.fetchedAt) out.meta[fetchedKey] = String(set.fetchedAt)
    }
    out.meta.sets = out.meta.sets || {}
    const header = out.meta.sets[kind]
    if (!header || !header.travelDate || !present.includes(String(header.travelDate))) {
      out.meta.sets[kind] = {
        travelDate: newest,
        fetchedAt: String(set.fetchedAt || ''),
        fetchedFrom: String(set.fetchedFrom || set.fetchedAt || ''),
        fetchedTo: String(set.fetchedTo || set.fetchedAt || ''),
        ...(set.fetchedAtIso ? { fetchedAtIso: set.fetchedAtIso } : {}),
      }
    }
  }
  restoreOpening('trains', 'trainsByDate', 'travelDateTrains', 'fetchedAtTrains')
  restoreOpening('buses', 'busesByDate', 'travelDateBuses', 'fetchedAtBuses')
  return { index: out, added, restored }
}

/**
 * Every `kind day` a document publishes, as a Set. The one spelling of "what main serves" that the checkpoint and the
 * publish both compare against: a rule kept in two places drifts (29 Dec 2026).
 */
export function daysMainPublishes(index) {
  const out = new Set()
  for (const kind of KINDS) {
    for (const day of Object.keys(index?.[kind]?.sets || {})) out.add(`${kind} ${day}`)
  }
  return out
}

/**
 * The `kind day` entries main publishes that the snapshot does not hold at all. Empty means nothing main serves would
 * disappear. A day that is there with fewer rows is not missing - `mergeDays` restores those numbers.
 */
export function daysMissingFrom(mainIndex, snapshot) {
  const ours = daysMainPublishes(snapshot)
  return [...daysMainPublishes(mainIndex)].filter((entry) => !ours.has(entry))
}

/**
 * The chunk files the named days point at, as repository paths. `buses 2026-12-27` and `trains 2026-12-27` are the
 * shapes `added`/`restored` use; the file names live on the set itself.
 */
export function filesOfDays(index, entries = []) {
  const out = new Set()
  for (const entry of entries) {
    const [kind, day] = String(entry).split(' ')
    const set = index?.[kind]?.sets?.[day]
    if (!set) continue
    for (const origin of Array.isArray(set.origins) ? set.origins : []) {
      if (origin && origin.file) out.add(`public/data/transportPrices/${kind === 'trains' ? 'train' : 'bus'}/${origin.file}`)
    }
    for (const file of Array.isArray(set.files) ? set.files : []) {
      const name = typeof file === 'string' ? file : file && file.name
      if (name) out.add(`public/data/transportPrices/${kind === 'trains' ? 'train' : 'bus'}/${name}`)
    }
  }
  return [...out].sort()
}

export function mergeMainDaysIntoSnapshot({ root, readDay = '', read = readFileSync, write = writeFileSync, git = execFileSync } = {}) {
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
  const { index, added, restored } = mergeDays(mainIndex, snapshot, { readDay })
  if (!added.length && !restored.length) return { added: [], restored: [] }
  write(indexPath, JSON.stringify(index, null, 1) + '\n')
  // The files those days point at come with them. On 29 Dec 2026 the merge put main's 27 and 28 back into the index
  // while their chunk files had been pruned from the tree, and the snapshot check refused the publish with 262
  // problems - an index that names files nobody has is worse than a missing day.
  return { added, restored, files: filesOfDays(index, [...added, ...restored]) }
}

const isMain = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href
if (isMain) {
  const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
  const at = process.argv.indexOf('--day')
  const readDay = at > -1 && process.argv[at + 1] ? String(process.argv[at + 1]) : ''
  const result = mergeMainDaysIntoSnapshot({ root, readDay })
  if (result.skipped) console.log(`::notice::${result.skipped}`)
  else if (!result.added.length && !result.restored.length) console.log('every day main publishes is already in the snapshot')
  else {
    if (result.added.length) console.log(`kept ${result.added.length} day(s) main publishes: ${result.added.join(', ')}`)
    if (result.restored.length) console.log(`restored ${result.restored.length} day(s) that had lost their rows: ${result.restored.join(', ')}`)
    if (result.files && result.files.length) {
      console.log(`::notice::${result.files.length} chunk file(s) belong to those days and come back with them`)
      writeFileSync('/tmp/keep-files.txt', result.files.join('\n') + '\n')
    }
  }
}
