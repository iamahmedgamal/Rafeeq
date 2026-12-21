import assert from 'node:assert/strict'
import test from 'node:test'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// 21 December 2026: the site's index and the app's bundled index describe the same days with different bytes - the
// published chunks are pretty-printed for a reader to diff, the bundle ships the same rows minified (465,909 bytes
// against 409,655 for one day). A hash copied from one index into the other describes a file that is not there.
//
// The first version of this test looked at bus files only, and buses were the half that had been fixed. The trains
// were the half that was wrong, and the dated copy - `meta.sets.trainsByDate[day].files[].sha256` - is the one the
// widget reads (TransportPrices.kt takes f["sha256"] from the dated list, not from the header). So every list an
// index can carry is checked here, in both trees, including the dated copies.

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const sha = file => createHash('sha256').update(readFileSync(file)).digest('hex')

const TREES = [
  { index: 'public/data/transport-prices.index.json', dir: 'public/data/transportPrices', label: 'the published index' },
  { index: 'src/data/transportPrices.index.json', dir: 'src/data/transportPrices', label: 'the bundled index' },
]

/** Every (mode, name, sha256, where) an index names, across both shapes it uses. */
function namedFiles(index) {
  const out = []
  const add = (mode, list, key, where) => {
    for (const entry of list || []) {
      const name = entry?.[key]
      if (name) out.push({ mode, name, sha256: entry.sha256, where })
    }
  }
  add('train', index?.trains?.origins, 'file', 'trains.origins')
  for (const [day, set] of Object.entries(index?.trains?.sets || {})) add('train', set?.origins, 'file', `trains.sets[${day}].origins`)
  for (const [day, set] of Object.entries(index?.meta?.sets?.trainsByDate || {})) add('train', set?.files, 'name', `meta.sets.trainsByDate[${day}].files`)
  for (const [day, set] of Object.entries(index?.buses?.sets || {})) add('bus', set?.origins, 'file', `buses.sets[${day}].origins`)
  for (const [day, set] of Object.entries(index?.meta?.sets?.busesByDate || {})) add('bus', set?.origins, 'file', `meta.sets.busesByDate[${day}].origins`)
  return out
}

for (const tree of TREES) {
  test(`${tree.label} carries a hash of the bytes beside it, everywhere it names a file`, () => {
    const indexPath = path.join(root, tree.index)
    if (!existsSync(indexPath)) return
    const index = JSON.parse(readFileSync(indexPath, 'utf8'))
    const entries = namedFiles(index)
    assert.ok(entries.length > 0, `${tree.label} names no file at all — the reader broke`)
    const wrong = []
    for (const entry of entries) {
      const file = path.join(root, tree.dir, entry.mode, entry.name)
      if (!existsSync(file)) { wrong.push(`${entry.where} ${entry.name}: no file`); continue }
      const digest = sha(file)
      if (entry.sha256 !== digest) {
        wrong.push(`${entry.where} ${entry.name}: index says ${String(entry.sha256).slice(0, 12)}… and the bytes are ${digest.slice(0, 12)}…`)
      }
    }
    assert.deepEqual(wrong, [], `${tree.label}: ${wrong.length} of ${entries.length} hash(es) describe a file that is not beside them`)
  })
}

test('the dated train copy is stamped, not just the header', () => {
  const indexPath = path.join(root, 'src/data/transportPrices.index.json')
  if (!existsSync(indexPath)) return
  const index = JSON.parse(readFileSync(indexPath, 'utf8'))
  const days = Object.entries(index?.meta?.sets?.trainsByDate || {})
  assert.ok(days.length > 0, 'the bundle carries no dated train set')
  for (const [day, set] of days) {
    for (const f of set?.files || []) {
      const file = path.join(root, 'src/data/transportPrices/train', f.name)
      if (!existsSync(file)) continue
      assert.equal(f.sha256, sha(file), `${day} ${f.name}: the dated copy the widget reads carries the wrong hash`)
    }
  }
})
