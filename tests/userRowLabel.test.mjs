import test from 'node:test'
import assert from 'node:assert/strict'
import {accountLabel, guestTail, shownOr} from '../src/admin/userRowLabel.js'

test('a guest row says زائر and a short tail, never the whole UID', () => {
  const uid = 'bXOeNtfBhybZovbCrz6hsQ0hH2m2'
  const label = accountLabel({uid, displayName: '', email: '', provider: 'anonymous'})
  assert.equal(label.name, 'زائر')
  assert.equal(guestTail(uid).length, 6, 'the tail is six characters')
  assert.equal(label.sub, `زائر · ${guestTail(uid)}`)
  assert.equal(label.sub.includes(uid), false, 'the whole UID must not be the row label')
})

test('two guests are told apart by their tail', () => {
  const a = accountLabel({uid: 'bXOeNtfBhybZovbCrz6hsQ0hH2m2', provider: 'anonymous'})
  const b = accountLabel({uid: 'UJlLnBe3SoMPxuCzWEpSlVrF44A2', provider: 'anonymous'})
  assert.notEqual(a.sub, b.sub)
  assert.equal(a.name, b.name)
})

test('a named account keeps its name and its email under it', () => {
  const label = accountLabel({uid: 'x', displayName: 'أحمد', email: 'a@b.c', provider: 'google.com'})
  assert.deepEqual(label, {name: 'أحمد', sub: 'a@b.c'})
})

test('the word null from the data reads as a named state, not as the word', () => {
  assert.equal(shownOr('null'), '—')
  assert.equal(shownOr('undefined'), '—')
  assert.equal(shownOr(''), '—')
  assert.equal(shownOr(null), '—')
  assert.equal(shownOr('Android'), 'Android')
  const label = accountLabel({uid: 'abc123', displayName: 'null', username: 'null', email: 'null', provider: 'password'})
  assert.equal(label.name, 'بدون اسم')
  assert.equal(label.sub, '')
})
