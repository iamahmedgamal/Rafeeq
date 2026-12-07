import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { transform } from 'esbuild'
import * as notice from '../src/utils/tripNotice.js'

const { tripToastText, TRIP_TOAST_MS } = notice
const read = rel => fs.readFileSync(new URL('../' + rel, import.meta.url), 'utf8')

// «ضيف لمشاويري» used to confirm itself by flipping its own label, and nothing else. On a phone the button is
// under the thumb, so the only sign that the press landed was a label you had to look back for. The press now
// says what happened, once, in a status region a screen reader announces, and fades by itself.

test('the confirmation names the service and says what happened', () => {
  assert.equal(tripToastText(true, 'بطاقة الرقم القومي'), 'اتضافت «بطاقة الرقم القومي» لمشاويري')
  assert.equal(tripToastText(false, 'بطاقة الرقم القومي'), 'اتشالت «بطاقة الرقم القومي» من مشاويري')
  assert.equal(tripToastText(true, ''), 'اتضافت لمشاويري')
})

test('the confirmation stays long enough to read and leaves on its own', () => {
  assert.ok(Number.isFinite(TRIP_TOAST_MS))
  assert.ok(TRIP_TOAST_MS >= 2000 && TRIP_TOAST_MS <= 4000, `a ${TRIP_TOAST_MS}ms confirmation is not readable`)
})

test('the add path raises the confirmation and it is announced, not only drawn', () => {
  const src = read('src/App.jsx')
  assert.ok(src.includes('flashTrip(tripToastText(added,s.name))'), 'the press raises the confirmation')
  assert.ok(src.includes('role="status"'), 'the toast is a status region')
  assert.ok(src.includes('aria-live="polite"'), 'and it is announced to a screen reader')
  assert.ok(src.includes('data-testid="trip-toast"'), 'and it can be found by test id')
  assert.ok(src.includes('{tripToastEl}'), 'the toast is rendered on the screen the press happens on')
  assert.ok(src.includes('setTimeout(()=>setTripToast(null),TRIP_TOAST_MS)'), 'and clears itself')
})

test('App.jsx still parses as JSX with the toast in it', async () => {
  await transform(read('src/App.jsx'), { loader: 'jsx' })
})
