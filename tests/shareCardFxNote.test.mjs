import test from 'node:test'
import assert from 'node:assert/strict'
import { appPricesCardSpec } from '../src/utils/shareCardSpecs.js'

// The spec returns the footnote as an array when it has lines and as one string when it falls back, so read it as a list.
const lines = card => [].concat(card.footnote)

const stamp = '2026-12-08T07:20:00.000Z'
const geneh = { source: 'geneh.app', rateType: 'cbe-sell', providerDelayMs: 3600000, rates: { USD: 50.25, EUR: 54.1 }, updatedAt: stamp }
const delayed = { source: 'exchangerate.dev', rateType: 'delayed-indicative', providerDelayMs: 900000, rates: { USD: 50.4, EUR: 54.3 }, updatedAt: stamp }
const arabic = /[\u0600-\u06FF]/

test('a Geneh card says the central-bank rate as Geneh publishes it, and calls itself a reference', () => {
  const card = appPricesCardSpec({ rates: geneh })
  const fx = lines(card).find(line => line.includes('البنك المركزي'))
  assert.ok(fx, 'the FX line must name the central bank for a Geneh snapshot')
  assert.match(fx, /جنيه/)
  assert.match(fx, /مش سعر تنفيذ/)
})

test('a delayed card never claims the central-bank rate, and carries its delay and its source time', () => {
  const card = appPricesCardSpec({ rates: delayed })
  const joined = lines(card).join(' | ')
  assert.match(joined, /استرشادي/)
  assert.match(joined, /15 دقيقة/)
  assert.ok(!/سعر بيع البنك المركزي/.test(joined), 'a delayed source must not borrow the central-bank sentence')
})

test('an unknown source gets no FX claim at all', () => {
  const card = appPricesCardSpec({ rates: { ...geneh, source: 'somewhere.else' } })
  assert.ok(!lines(card).some(line => /البنك المركزي|استرشادي من exchangerate/.test(line)))
  assert.ok(lines(card).length >= 1, 'the card still carries its generic footnote')
})

test('a card with no rates keeps the generic footnote', () => {
  const card = appPricesCardSpec({})
  assert.deepEqual(lines(card), ['أسعار استرشادية وبتتغير خلال اليوم.'])
})
