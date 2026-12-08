import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed, 8 Dec: a zero counter is not information. The count only appears once there is at least one event.
test('the unified timeline shows its count only when it has one', () => {
  const src = readFileSync(new URL('../src/components/Family.jsx', import.meta.url), 'utf8')
  assert.ok(!src.includes('({unifiedTimeline.length})'), 'the counter is printed even at zero')
  assert.match(src, /unifiedTimeline\.length\?` \(\$\{unifiedTimeline\.length\}\)`/)
})
