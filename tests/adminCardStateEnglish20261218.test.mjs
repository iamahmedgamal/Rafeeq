// The card state line draws a default Arabic sentence when a card has no text of its own. An English screen
// must not show that sentence in Arabic, and must not glue an English next step onto it either.
import test from 'node:test'
import assert from 'node:assert/strict'
import { CARD_STATE_DEFAULTS, cardStateLine } from '../src/utils/cardState.js'
import { adminText } from '../src/admin/adminI18n.js'

const ARABIC = /[\u0600-\u06FF]/

test('every card state default has an English translation', () => {
  for (const [kind, ar] of Object.entries(CARD_STATE_DEFAULTS)) {
    const en = adminText('en', ar)
    assert.notEqual(en, ar, `${kind} has no English entry for ${ar}`)
    assert.ok(!ARABIC.test(en), `${kind} still carries Arabic in English: ${en}`)
  }
})

test('the line keeps body and suffix apart so only the body is translated', () => {
  const idle = cardStateLine({ state: 'idle', next: 'Press the refresh button.' })
  assert.equal(idle.body, CARD_STATE_DEFAULTS.idle)
  assert.equal(idle.suffix, ' Press the refresh button.')
  assert.equal(idle.sentence, `${idle.body}${idle.suffix}`)
  assert.equal(`${adminText('en', idle.body)}${idle.suffix}`, 'Not loaded yet. Press the refresh button.')
  assert.ok(!ARABIC.test(`${adminText('en', idle.body)}${idle.suffix}`))
})

test('a caller-supplied sentence is drawn as it is', () => {
  const line = cardStateLine({ state: 'error', text: 'The export log batch did not load.' })
  assert.equal(adminText('en', line.body), 'The export log batch did not load.')
})
