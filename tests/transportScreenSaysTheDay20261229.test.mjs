// The screen says which day it is serving.
//
// 29 Dec 2026: the index said `travelDateBuses: 2026-12-28` and the app presented yesterday's prices as today's. The
// index now carries `dataThrough` and `todayCairo`, so the screen compares two strings instead of running a clock, and
// says the date it serves when the day is behind (main: «أسعار {التاريخ} … مش «النهاردة» على بيانات أمبارح»).
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../src/components/TransportPrices.jsx', import.meta.url), 'utf8')

test('a day behind today is announced with its own date', () => {
  assert.match(src, /data-testid="transport-data-through"/)
  assert.match(src, /index\.meta\.dataThrough<index\.meta\.todayCairo/)
  assert.match(src, /الأسعار دي ليوم \{date\}/)
  assert.match(src, /arDate\(index\.meta\.dataThrough\)/)
})

test('the comparison needs no clock in the screen: both sides come from the index', () => {
  assert.doesNotMatch(src, /dataThrough[\s\S]{0,80}new Date\(\)/, 'the screen must not compute today itself')
})

test('the banner is silent when the index does not carry the two fields yet', () => {
  assert.match(src, /\{index&&index\.meta\?\.dataThrough&&index\.meta\?\.todayCairo&&/, 'no fields, no banner')
})
