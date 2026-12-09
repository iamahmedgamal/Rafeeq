// The draft guard stops a navigation while a draft is unsaved. Its question has to name both answers, because a
// native confirm shows generic buttons and the reader has no other way to know which one keeps the draft.
import test from 'node:test'
import assert from 'node:assert/strict'
import { ADMIN_DRAFT_NAVIGATION, attachAdminDraftProtection } from '../src/admin/draftNavigation.js'

const fire = (target) => {
  const event = new Event(ADMIN_DRAFT_NAVIGATION, { cancelable: true })
  target.dispatchEvent(event)
  return event
}

test('the question names the answer that drops the draft and the answer that keeps it', () => {
  const target = new EventTarget()
  let asked = ''
  attachAdminDraftProtection(target, { dirty: true, saving: false, confirm: message => { asked = message; return false }, alert: () => {} })
  const event = fire(target)
  assert.equal(event.defaultPrevented, true, 'staying did not stop the navigation')
  assert.match(asked, /سيبها/, 'the question does not name the answer that drops the draft')
  assert.match(asked, /ارجع/, 'the question does not name the answer that keeps the draft')
})

test('accepting the question lets the navigation through', () => {
  const target = new EventTarget()
  attachAdminDraftProtection(target, { dirty: true, saving: false, confirm: () => true, alert: () => {} })
  assert.equal(fire(target).defaultPrevented, false)
})

test('a busy save is refused with its own sentence', () => {
  const target = new EventTarget()
  let told = ''
  attachAdminDraftProtection(target, { dirty: true, saving: true, confirm: () => true, alert: message => { told = message } })
  assert.equal(fire(target).defaultPrevented, true)
  assert.match(told, /حفظ شغالة/)
})
