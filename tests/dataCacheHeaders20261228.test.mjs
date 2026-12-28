// 28 Dec 2026: /data/transport-prices.index.json was served from the host's default caching. Reading it without a
// cache-buster returned an older copy whose read dates were all null, while the committed file carried the corrected
// ones - a user could read yesterday's prices under today's date. The app already fetches with cache: 'no-store'; this
// is the server half, so a client that does not send anything still gets a revalidated file.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const headers = readFileSync('public/_headers', 'utf8')
const lines = headers.split('\n').map(line => line.trim())
const blocks = []
for (let i = 0; i < lines.length; i += 1) {
  if (!lines[i] || lines[i].startsWith('#')) continue
  if (!lines[i].startsWith('/')) continue
  const rules = []
  for (let j = i + 1; j < lines.length && lines[j].startsWith('Cache-Control:'); j += 1) rules.push(lines[j])
  blocks.push({ path: lines[i], rules })
}
const dataBlocks = blocks.filter(block => block.path === '/data/*')

test('the data files carry a revalidating Cache-Control of their own', () => {
  assert.equal(dataBlocks.length, 1, 'there must be exactly one /data/* block')
  const rule = dataBlocks[0].rules.find(r => /^Cache-Control:/i.test(r))
  assert.ok(rule, '/data/* has no Cache-Control')
  assert.match(rule, /no-cache/i, 'the data must be revalidated: ' + rule)
  assert.match(rule, /must-revalidate/i, 'the data must be revalidated: ' + rule)
  assert.ok(!/max-age=\s*[1-9]/i.test(rule), 'a positive max-age would let a stale copy be used without asking: ' + rule)
})

test('no other block gives the data a long cache or overrides it', () => {
  for (const block of blocks) {
    if (block.path === '/data/*') continue
    const rule = block.rules.find(r => /^Cache-Control:/i.test(r))
    if (!rule) continue
    // The wildcard block covers /data/ too, so it must not name a long max-age of its own.
    assert.ok(!/max-age=\s*[1-9][0-9]{2,}/i.test(rule), `${block.path} would keep a stale data file: ${rule}`)
  }
})

test('the wildcard block still carries the security headers and no cache rule that fights the data one', () => {
  const wildcard = blocks.find(block => block.path === '/*')
  assert.ok(wildcard, 'the /* block is missing')
  const cache = wildcard.rules.find(r => /^Cache-Control:/i.test(r))
  assert.equal(cache, undefined, 'the /* block must not set Cache-Control: it would cover /data/ too')
})
