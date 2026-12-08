import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed, 8 Dec: 41 of 45 avatars in the picker were frozen. The animation budget was twelve cards taken in DOM
// order, and the free avatars come first and can never animate, so the budget was spent before reaching the pro
// cards. Only pro-only cards count now, and the effect waits for the grid instead of giving up on the first frame.
const src = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')

test('only a pro-only card is marked as animatable', () => {
  assert.match(src, /data-avatar-card=\{a\.id\} data-avatar-anim=\{a\.proOnly&&!a\.vipOnly\?'1':'0'\} className=\{/)
})

test('the twelve-card budget skips cards that can never move', () => {
  assert.match(src, /if\(el\.dataset\.avatarAnim!=='1'\)continue\n\s*const r=el\.getBoundingClientRect\(\)/)
})

test('the effect waits for the grid to mount instead of returning on an empty ref', () => {
  assert.ok(!/const root=gridRef\.current\n\s*if\(!root\)return/.test(src), 'the effect still gives up when the grid is not mounted yet')
  assert.match(src, /let root=gridRef\.current/)
  assert.match(src, /if\(tries\+\+<180\)retryFrame=requestAnimationFrame\(start\)/)
})
