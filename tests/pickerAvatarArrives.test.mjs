import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// Ahmed, 9 Dec: the picker reads as a sticker sheet that has not loaded. The arrival existed in AvatarSvg
// but nothing in the picker ever reached it: every free card is out of liveIds, so `still` is true on all
// of them, and every pro card is stopped by `av.proOnly`. The picker is the one place a person is looking
// at an avatar on purpose, so it asks for the arrival itself with an `entrance` prop that the feed never
// passes. The loop stays off there: the arrival is one 260 ms run, not motion on a card nobody chose.
const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
const community = readFileSync(new URL('../src/components/Community.jsx', import.meta.url), 'utf8')
const svg = readFileSync(new URL('../src/components/AvatarSvg.jsx', import.meta.url), 'utf8')
const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8')

test('the picker card asks for the arrival even though it is frozen', () => {
  assert.match(app, /<AvatarSvg still=\{!liveIds\.includes\(a\.id\)\} entrance avatarId=\{a\.id\}/)
})

test('nothing in the feed asks for it, so a feed avatar still holds still', () => {
  const calls = community.match(/<AvatarSvg[^>]*>/g) || []
  assert.ok(calls.length >= 4, 'the feed renders avatars')
  for (const call of calls) assert.ok(!call.includes('entrance'), 'a feed avatar asked for the arrival: ' + call.slice(0, 60))
})

test('the arrival is not cancelled by the freeze class', () => {
  // `rf-av-still` is `animation:none!important`, so an entrance asked for on a frozen avatar has to skip
  // that class or it never runs.
  assert.match(svg, /const stillCls = still && !entrance \? ' rf-av-still' : ''/)
  assert.ok(css.includes('.rf-av-still,.rf-av-still *{animation:none!important}'))
})

test('a locked pro card arrives as well, because it is on screen too', () => {
  // The whole grid lands, not only the free row: 33 cards sitting still next to 10 that arrive read as a
  // half-loaded sheet. `entrance` overrides the pro gate for the picker and only for the picker.
  assert.match(svg, /const arrive = entrance \|\| \(!still && !av\.proOnly\) \? 'rf-av-in' : ''/)
})

test('the arrival is one run of the same 260 ms entrance, not a second animation', () => {
  assert.match(svg, /const arrive = entrance \|\| \(!still && !av\.proOnly\) \? 'rf-av-in' : ''/)
  assert.ok(css.includes('.rf-av-in{animation:rf-av-in 260ms cubic-bezier(.23,1,.32,1) both}'))
  assert.ok(css.includes('@keyframes rf-av-in{from{opacity:.35;transform:scale(.94)}to{opacity:1;transform:scale(1)}}'))
})

test('the free loop stays off in the picker, so the grid does not breathe', () => {
  assert.match(svg, /\(still\|\|av\.proOnly\?'':' rf-av-free-pulse'\)/)
  assert.ok(css.includes('.rf-av-free-pulse{animation:rf-av-free-pulse 4.4s ease-in-out infinite}'))
})
