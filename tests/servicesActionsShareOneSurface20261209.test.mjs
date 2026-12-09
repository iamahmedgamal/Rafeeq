// On the services screen the two actions («مشاويري» and «أقرب مكتب») sit one above the other. «مشاويري» had a brand
// tint and «أقرب مكتب» was painted with the page background, so in the dark theme it rendered as a black slab that
// read as a disabled button next to an enabled one (measured 9 Dec: rgb(5,17,19) against rgba(15,118,110,0.15)).
// They share one surface now; this pins it so the page background cannot come back.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8')

test('the inline nearest-office action shares the trips action surface', () => {
  const src = read('src/components/NearestOffice.jsx')
  const inline = src.match(/inline \? '(inline-flex[^']+)'/)
  assert.ok(inline, 'the inline variant is still on the nearest-office button')
  assert.match(inline[1], /bg-brand\/15/, 'it keeps the same brand tint as the trips action')
  assert.ok(!/bg-paper|bg-night\b/.test(inline[1]), 'it no longer paints the page background, which read as disabled')
})

test('both actions keep the 44px floor', () => {
  const src = read('src/components/NearestOffice.jsx')
  assert.match(src, /inline-flex min-h-11 flex-1/, 'the inline action stays 44 tall and shares the row')
})
