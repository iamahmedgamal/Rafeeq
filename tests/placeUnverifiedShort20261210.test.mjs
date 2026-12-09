// Main, 10 Dec (item 21): 356 of the 1108 place rows carry coordinates that no source backs, and the sheet handed
// the reader one long sentence before it said what to do. The short line comes first, the office's own sourcing note
// stays one tap away, and a phone number becomes a button instead of a wall of text.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const src = fs.readFileSync(new URL('../src/components/Places.jsx', import.meta.url), 'utf8')

test('an unverified pin says what to do in one short line', () => {
  assert.match(src, /data-testid="place-coordinate-unverified"[^>]*>\{trEn\('الإحداثيات مش متحققة — راجع المكتب أو اتصل قبل ما تروح', lang\)\}/)
  assert.ok(!src.includes('فمفيش ودّيني للدبوس ده'), 'the long sentence is no longer what the reader meets first')
})

test('the office note is still there, one tap away', () => {
  assert.match(src, /data-testid="place-coordinate-why"[\s\S]{0,200}\{sheet\.coordinateNote\}/, 'the sourced note is kept under «ليه؟»')
  assert.match(src, /<summary[^>]*>\{trEn\('ليه؟', lang\)\}<\/summary>/)
})

test('a phone number becomes a button, and only when there is one', () => {
  assert.match(src, /telHref\(sheet\.phone\)&&<a data-testid="place-call-office"/, 'the call row is gated on a real number')
  assert.match(src, /اتصل بالمكتب/)
})

test('a verified pin keeps its own note and gains nothing new', () => {
  assert.match(src, /placePinVerified\(sheet\)\s*\n?\s*\?<p data-testid="place-coordinate-note"/, 'the verified branch is untouched')
  assert.ok(!/placePinVerified\(sheet\)[\s\S]{0,80}place-coordinate-unverified/.test(src), 'the short line never shows on a verified pin')
})
