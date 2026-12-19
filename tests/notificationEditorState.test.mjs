// The panel's card state: the preview on the screen has to be the message that would actually go out, and a draft
// that cannot be saved must not look like the text in force.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { NOTIFICATION_TEMPLATES, NOTIFICATION_TEMPLATE_LIMITS, notificationEditorState } from '../src/utils/notificationTemplates.js'

const panel = readFileSync(new URL('../src/admin/AdminNotifications.jsx', import.meta.url), 'utf8')
const code = NOTIFICATION_TEMPLATES.find(t => t.key === 'payment_activated')
const storedRow = { title: 'رفيق برو اتفعّل', body: 'دفعتك {requestId} اتأكدت، والاشتراك لحد {until}.' }
const unusableDraft = { title: 'رفيق برو اتفعّل', body: 'الاشتراك اتفعل.' }

test('a template nobody touched and never stored sends the code text and counts as no change', () => {
  const state = notificationEditorState('payment_activated', {}, {})
  assert.equal(state.outgoingFrom, 'code')
  assert.equal(state.differs, false)
  assert.equal(state.problem, '')
  assert.equal(state.value.title, code.title)
  // 16 Dec 2026, Muse's final copy for the Pro notice.
  assert.equal(state.preview.body, 'اشتراكك شغال لحد 15 يناير 2027. طلبك رقم REQ-1042.')
})

test('a stored row is what the preview shows and what goes out', () => {
  const state = notificationEditorState('payment_activated', { payment_activated: storedRow }, {})
  assert.equal(state.outgoingFrom, 'stored')
  assert.equal(state.differs, false)
  assert.equal(state.preview.source, 'custom')
  assert.equal(state.preview.body, 'دفعتك REQ-1042 اتأكدت، والاشتراك لحد 15 يناير 2027.')
})

test('a draft that dropped a value is named, and the code text is what the preview shows', () => {
  const state = notificationEditorState('payment_activated', {}, { payment_activated: unusableDraft })
  assert.match(state.problem, /لازم يفضل فيه/)
  assert.match(state.problem, /\{requestId\}/)
  assert.equal(state.outgoingFrom, 'code')
  assert.equal(state.preview.source, 'code')
  assert.notEqual(state.preview.body, unusableDraft.body, 'the preview must not show a draft that cannot be saved')
  assert.equal(state.differs, true, 'the person still has an edit to fix')
})

test('the same draft beside a stored row keeps the stored text in force, not the code text', () => {
  const state = notificationEditorState('payment_activated', { payment_activated: storedRow }, { payment_activated: unusableDraft })
  assert.match(state.problem, /لازم يفضل فيه/)
  assert.equal(state.outgoingFrom, 'stored')
  assert.equal(state.preview.source, 'custom')
  assert.equal(state.preview.body, 'دفعتك REQ-1042 اتأكدت، والاشتراك لحد 15 يناير 2027.')
})

test('typing a template back to the code text is not a change', () => {
  const typed = { title: code.title, body: code.body }
  const state = notificationEditorState('payment_activated', {}, { payment_activated: typed })
  assert.equal(state.differs, false, 'a row identical to the code text must not be saved as a custom row')
})

test('a draft over the length the channel allows is refused with the cap', () => {
  const long = 'ا'.repeat(NOTIFICATION_TEMPLATE_LIMITS.body + 1)
  const state = notificationEditorState('transit_reward', {}, { transit_reward: { title: 'مكافأة', body: `${long} {points} {route}` } })
  assert.match(state.problem, new RegExp(String(NOTIFICATION_TEMPLATE_LIMITS.body)))
  assert.equal(state.outgoingFrom, 'code')
})

test('«رجّع نص الكود» shows the code text it goes back to while the stored row is still the one being sent', () => {
  const state = notificationEditorState('payment_activated', { payment_activated: storedRow }, { payment_activated: null })
  assert.equal(state.reverted, true)
  assert.equal(state.differs, true, 'a revert has to be saved like any other change')
  assert.equal(state.value.title, code.title, 'the card shows the text it is going back to')
  assert.equal(state.outgoingFrom, 'stored', 'until it is saved, the stored row is still what goes out')
  assert.equal(state.preview.source, 'custom')
})

test('the screen prints the cap next to the count and counts changes from the same state', () => {
  assert.ok(panel.includes('NOTIFICATION_TEMPLATE_LIMITS.title') && panel.includes('NOTIFICATION_TEMPLATE_LIMITS.body'), 'both fields must show the limit the save enforces')
  assert.match(panel, /changed = cards\.filter\(card => card\.state\.differs\)/)
  assert.ok(panel.includes('{problem && ('), 'an unusable draft has to say so on its own card')
  assert.ok(panel.includes('هيوصل كده'), 'the preview still names where its text comes from')
})
