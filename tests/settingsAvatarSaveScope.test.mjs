import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')

test('the settings payload does not carry customAvatars', () => {
  const start = src.indexOf('const buildSettingsPayload')
  const block = src.slice(start, src.indexOf('const proposeSettings'))
  assert.ok(block.length > 0, 'payload builder found')
  assert.doesNotMatch(block, /^\s*customAvatars,\s*$/m)
  assert.match(block, /customAvatars is deliberately not written/)
})

test('the local avatar list still exists for the settings screen', () => {
  assert.match(src, /const \[customAvatars,setCustomAvatars\]=useState\(\[\]\)/)
})
