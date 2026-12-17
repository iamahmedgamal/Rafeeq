import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { rewardTitleFor, redemptionCost, redemptionAt } from '../src/admin/rewardRowText.js'

const catalog = [{ id: 'rw-1', title: 'إطار ذهبي' }, { id: 'rw-2', title: '' }]

test('a redemption names the reward instead of printing its id', () => {
  assert.equal(rewardTitleFor('rw-1', catalog), 'إطار ذهبي')
  assert.equal(rewardTitleFor('rw-2', catalog), 'مكافأة مش في القائمة المحمّلة')
  assert.equal(rewardTitleFor('missing', catalog), 'مكافأة مش في القائمة المحمّلة')
  assert.equal(rewardTitleFor('rw-1', null), 'مكافأة مش في القائمة المحمّلة')
})

test('a missing cost is named, never printed as undefined or zero', () => {
  assert.equal(redemptionCost(20), '20 نقطة')
  assert.equal(redemptionCost(0), '0 نقطة')
  assert.equal(redemptionCost(undefined), 'التكلفة مش مسجّلة')
  assert.equal(redemptionCost('abc'), 'التكلفة مش مسجّلة')
})

test('the redemption time is formatted for Cairo, and a missing time says so', () => {
  assert.equal(redemptionAt('2026-12-07T12:30:00.000Z'), '7 ديسمبر 2026، 2:30 م')
  assert.equal(redemptionAt(null), 'الوقت مش مسجّل')
  assert.equal(redemptionAt('not a date'), 'الوقت مش مسجّل')
  assert.equal(redemptionAt({ toDate: () => new Date('2026-12-07T12:30:00.000Z') }), '7 ديسمبر 2026، 2:30 م')
})

test('the screen uses those three helpers and prints no raw id or timestamp', () => {
  const src = readFileSync(new URL('../src/admin/AdminRewards.jsx', import.meta.url), 'utf8')
  assert.match(src, /rewardTitleFor\(row\.rewardId,rows,lang\)/)
  assert.match(src, /redemptionCost\(row\.cost,lang\)/)
  assert.match(src, /redemptionAt\(row\.at,lang\)/)
  assert.ok(!/\{row\.rewardId\}/.test(src))
  assert.ok(!/\{row\.at\}/.test(src))
  assert.ok(!/\{row\.cost\} نقطة/.test(src))
})
