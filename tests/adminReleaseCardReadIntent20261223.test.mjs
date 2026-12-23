// P3 (dashboard, 23 Dec 2026): the overview's «آخر إصدار منشور» card was a button that landed on a section reading
// «قسم «الإصدارات» لم يُقرأ بعد» - the card had the answer and the section looked empty. The gate itself is right (it
// exists so ten tabs nobody looked at do not read ten pages); what was missing is that the click IS the person opening
// it. The card now carries that intent, and the section reads once on arrival.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'

import { markReadIntent, consumeReadIntent } from '../src/admin/queueIntent.js'

const root = new URL('../', import.meta.url)
const read = p => fs.readFileSync(new URL(p, root), 'utf8')

function withStorage() {
  const store = new Map()
  globalThis.sessionStorage = {
    getItem: k => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: k => store.delete(k)
  }
  return store
}

test('the intent survives the tab switch and is consumed exactly once', () => {
  withStorage()
  markReadIntent('releases')
  assert.equal(consumeReadIntent('releases'), true, 'the destination reads it')
  assert.equal(consumeReadIntent('releases'), false, 'and the next visit asks as usual')
})

test('an intent for another tab is not spent by this one', () => {
  withStorage()
  markReadIntent('releases')
  assert.equal(consumeReadIntent('users'), false)
  assert.equal(consumeReadIntent('releases'), true)
})

test('the card marks the intent and the shell opens the section it names', () => {
  const overview = read('src/admin/AdminOverview.jsx')
  // 23 Dec 2026: the tile's label says what it counts now («فتحوا على آخر إصدار منشور»); the read intent on that card is
  // what this test holds, and it moved with the label.
  const card = overview.slice(overview.indexOf("label={at('فتحوا على آخر إصدار منشور')"))
  assert.match(card.slice(0, 2000), /markReadIntent\('releases'\)/, 'the card carries the intent')
  const shell = read('src/Admin.jsx')
  assert.match(shell, /if\(consumeReadIntent\(tab\)\) openTab\(tab\)/, 'the shell opens the section once')
  // The gate is untouched: a section still asks before it mounts unless a card said the person meant it.
  assert.match(shell, /function ReadGate\(/)
})
