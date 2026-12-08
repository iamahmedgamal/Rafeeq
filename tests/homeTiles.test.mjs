import test from 'node:test'
import assert from 'node:assert/strict'
import { homeTilesWithDayCard } from '../src/utils/homeTiles.js'

const tile = id => ({ id, t: id })
const row = [tile('community'), tile('expenses'), tile('services'), tile('transit'), tile('worship'), tile('bills'), tile('abroad')]
const day = tile('cards')

// أحمد: «مش أهم حاجة، ممكن تتحط جنب سفر وفلوس» — فالكارت بقى مربع عادي في الصف، ملزوق في «سفر وفلوس».

test('the card of the day sits immediately before سفر وفلوس', () => {
  const out = homeTilesWithDayCard(row, day)
  const i = out.findIndex(c => c.id === 'cards')
  assert.equal(out[i + 1].id, 'abroad', 'the day card must be the tile right before سفر وفلوس')
  assert.equal(out.length, row.length + 1)
})

test('with no سفر وفلوس tile the card goes last instead of disappearing', () => {
  const out = homeTilesWithDayCard(row.filter(c => c.id !== 'abroad'), day)
  assert.equal(out[out.length - 1].id, 'cards')
  assert.equal(out.length, row.length)
})

test('a day card already in the row is moved, never drawn twice', () => {
  const out = homeTilesWithDayCard([...row, day], day)
  assert.equal(out.filter(c => c.id === 'cards').length, 1)
  const i = out.findIndex(c => c.id === 'cards')
  assert.equal(out[i + 1].id, 'abroad')
})

test('without a day card the row is left exactly as it was', () => {
  assert.deepEqual(homeTilesWithDayCard(row, null), row)
  assert.deepEqual(homeTilesWithDayCard(row, undefined), row)
})

test('the family tile keeps its own section and stays out of the row', () => {
  const withFamily = [...row, tile('family')]
  assert.equal(homeTilesWithDayCard(withFamily, day, { showFamily: true }).some(c => c.id === 'family'), false)
  assert.equal(homeTilesWithDayCard(withFamily, day, { showFamily: false }).some(c => c.id === 'family'), true)
})

test('bad input does not throw and does not invent tiles', () => {
  assert.deepEqual(homeTilesWithDayCard(null, null), [])
  assert.deepEqual(homeTilesWithDayCard(null, day), [day], 'an empty row still shows the card, it does not hide it')
  assert.deepEqual(homeTilesWithDayCard([null, { id: '' }, tile('a')], day), [tile('a'), day])
})
