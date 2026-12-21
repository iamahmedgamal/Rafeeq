// A cancelled section is not a card to hide, it is a card that must not travel (owner, 21 Dec 2026, from Muse's review
// of the live screen: cancelled sections were still listed there). The app reads settings/liveControl itself, so a card
// left in the published document is a card on every phone whatever the dashboard draws.
import test from 'node:test'
import assert from 'node:assert/strict'
import { liveCardsWithoutDisabled, liveConfiguration } from '../src/utils/liveControl.js'
import { validatePublication } from '../server/_publishedSettings.js'

const doc = () => ({
  schemaVersion: 1,
  cards: [
    { id: 'community', state: 'active', title: 'المجتمع' },
    { id: 'products', state: 'hidden', title: 'دليل المنتجات' },
    { id: 'services', state: 'maintenance', title: 'المصالح' }
  ],
  banner: {}
})

test('a cancelled section leaves the list, the others stay in order', () => {
  const out = liveCardsWithoutDisabled(doc().cards, ['community'])
  assert.deepEqual(out.map(r => r.id), ['products', 'services'])
  assert.deepEqual(liveCardsWithoutDisabled(doc().cards, []).map(r => r.id), ['community', 'products', 'services'])
  assert.deepEqual(liveCardsWithoutDisabled(doc().cards, null).map(r => r.id), ['community', 'products', 'services'])
  assert.deepEqual(liveCardsWithoutDisabled(null, ['community']), [])
})

test('the published document carries no card for a cancelled section, and no state for one either', () => {
  const normalized = validatePublication('liveControl', doc())
  assert.ok(normalized && Array.isArray(normalized.cards), 'the document is valid to publish')
  const cards = liveCardsWithoutDisabled(normalized.cards, ['community', 'products'])
  const published = { ...normalized, cards, states: Object.fromEntries(cards.filter(r => r.state).map(r => [r.id, r.state])) }
  assert.deepEqual(published.cards.map(r => r.id), ['services'])
  assert.deepEqual(Object.keys(published.states), ['services'])
  assert.equal('community' in published.states, false, 'a cancelled section still has a published state')
})

test('a section that is not cancelled keeps its own state', () => {
  const normalized = validatePublication('liveControl', doc())
  const cards = liveCardsWithoutDisabled(normalized.cards, ['community'])
  assert.equal(cards.find(r => r.id === 'services').state, 'maintenance')
  assert.equal(cards.find(r => r.id === 'products').state, 'hidden')
})
