// A share-alike archive the licences page names must be a file a reader can open.
//
// Measured 19 Dec 2026: /open-data/egypt-products-open-food-facts.json answered 404 while src/data/licences.json
// named it as `open-data-archive/egypt-products-open-food-facts.json` - a repository folder, not a URL. Ahmed's rule
// (19 Dec 2026): a file at or under 5 MB is published so its path works, a bigger one is linked in the repository,
// and in no case is a path named that leads nowhere.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync, statSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const ARCHIVE = 'open-data-archive/egypt-products-open-food-facts.json'
const PUBLISHED = 'public/open-data/egypt-products-open-food-facts.json'
const LIMIT = 5 * 1024 * 1024

test('the share-alike archive is published byte for byte, because it is small enough', () => {
  assert.ok(existsSync(join(root, ARCHIVE)), 'the archive itself is missing')
  const size = statSync(join(root, ARCHIVE)).size
  assert.ok(size <= LIMIT, `the archive is ${size} bytes, over the ${LIMIT} publish ceiling`)
  assert.ok(existsSync(join(root, PUBLISHED)), 'the archive is not in the published tree, so its path is a 404')
  assert.ok(readFileSync(join(root, ARCHIVE)).equals(readFileSync(join(root, PUBLISHED))), 'the published copy is not a byte copy of the archive')
  assert.equal(statSync(join(root, PUBLISHED)).size, size)
})

test('the licences page names the path the file is served from', () => {
  const data = JSON.parse(readFileSync(join(root, 'src/data/licences.json'), 'utf8'))
  const assets = data.entries.flatMap(entry => entry.assets || [])
  const named = assets.filter(asset => asset.includes('egypt-products-open-food-facts.json'))
  assert.equal(named.length, 1, 'the archive is named once')
  assert.equal(named[0], PUBLISHED, 'the page names a path that is not the published file')
  // And every path the page names under public/ has to exist, or the credits list points at nothing.
  for (const asset of assets.filter(a => a.startsWith('public/'))) {
    assert.ok(existsSync(join(root, asset)), `${asset} is named on the licences page and does not exist`)
  }
})
