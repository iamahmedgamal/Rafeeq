import assert from 'node:assert/strict'
import test from 'node:test'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// 21 December 2026: the site's index and the app's bundled index describe the same days with different bytes - the
// published chunks are pretty-printed for a reader to diff, the bundle ships the same rows minified (465,909 bytes
// against 409,655 for one day). A hash copied from one index into the other describes a file that is not there, so
// every entry is checked against the file that sits beside its own index, in both trees.
//
// This is the guard, not the fix: the fix is that scripts/sync-bundle-transport.mjs stamps the bundle's hashes from
// the bundle's own bytes. Without this test the two drift back apart the next time someone copies a day across.

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const sha = file => createHash('sha256').update(readFileSync(file)).digest('hex')

const TREES = [
  { index: 'public/data/transport-prices.index.json', dir: 'public/data/transportPrices', label: 'the published index' },
  { index: 'src/data/transportPrices.index.json', dir: 'src/data/transportPrices', label: 'the bundled index' },
]

for (const tree of TREES) {
  test(`${tree.label} carries a hash of the bytes beside it, for every bus file`, () => {
    const indexPath = path.join(root, tree.index)
    if (!existsSync(indexPath)) return
    const index = JSON.parse(readFileSync(indexPath, 'utf8'))
    const wrong = []
    let checked = 0
    const sets = [
      ...Object.entries(index?.buses?.sets || {}),
      ...Object.entries(index?.meta?.sets?.busesByDate || {}),
    ]
    for (const [day, set] of sets) {
      for (const origin of set?.origins || []) {
        if (!origin?.file) continue
        const file = path.join(root, tree.dir, 'bus', origin.file)
        if (!existsSync(file)) { wrong.push(`${day} ${origin.file}: no file`); continue }
        checked += 1
        const digest = sha(file)
        if (origin.sha256 !== digest) {
          wrong.push(`${day} ${origin.file}: index says ${String(origin.sha256).slice(0, 12)}… and the bytes are ${digest.slice(0, 12)}…`)
        }
      }
    }
    assert.ok(checked > 0, `${tree.label} names no bus file at all — the reader broke`)
    assert.deepEqual(wrong, [], `${tree.label}: ${wrong.length} hash(es) describe a file that is not beside them`)
  })
}
