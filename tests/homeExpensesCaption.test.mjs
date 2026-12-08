// The home expenses card counts the budget cycle the user's start day defines, so its caption may not call
// that number a month or a lifetime total. The card and the Android widget must name the same period.
// Ahmed, 8 Dec.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { expensesCardCaption, expensesWidgetData, EXPENSES_SETTINGS_KEY } from '../src/utils/expensesStore.js'

const home = readFileSync(new URL('../src/components/HomeHub.jsx', import.meta.url), 'utf8')
const fake = startDay => ({ getItem: k => (k === EXPENSES_SETTINGS_KEY ? JSON.stringify({ startDay }) : null), setItem: () => {} })

test('the caption names the cycle and the day it starts, not a month and not a total', () => {
  const w = expensesWidgetData(fake(25), new Date('2026-12-08T10:00:00+02:00'))
  assert.equal(w.expPeriodStart, '2026-11-25', 'the cycle starts on the 25th')
  assert.equal(expensesCardCaption(w, true), 'مصروف الدورة من 25 نوفمبر · لسه مفيش مصروفات')
  assert.equal(expensesCardCaption(w, false), 'مصروف الدورة من 25 نوفمبر · والتفاصيل في برو')
  const first = expensesWidgetData(fake(1), new Date('2026-12-08T10:00:00+02:00'))
  assert.equal(expensesCardCaption(first, false), 'مصروف الدورة من 1 ديسمبر · والتفاصيل في برو')
})

test('no month label and no total label is left on the card', () => {
  assert.equal(home.includes('مصروفات الشهر'), false, 'the card counted a cycle, not a month')
  assert.equal(home.includes('إجمالي المصروفات'), false, 'the card counted a cycle, not a lifetime total')
  assert.ok(home.includes('{expensesCardCaption(e,noSpend)}'), 'the card takes its caption from the store')
})

test('the card and the widget name the same period', () => {
  const w = expensesWidgetData(fake(25), new Date('2026-12-08T10:00:00+02:00'))
  assert.ok(w.expSub.startsWith('من 25 نوفمبر'), 'the widget says the same start day')
  assert.ok(expensesCardCaption(w, true).includes(w.expSub.replace(' · لسه مفيش مصروفات', '')), 'the card carries the widget period')
})
