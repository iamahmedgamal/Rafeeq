import test from 'node:test'
import assert from 'node:assert/strict'
import { VISA_GUIDES } from '../src/data/visaGuides.js'
import { VISA_AVAILABILITY, VISA_AVAILABILITY_UNREAD } from '../src/utils/visaAvailability.js'

const keys = new Set(VISA_GUIDES.flatMap(g => g.types.map(t => g.id + '/' + t.id)))

test('every visa type has an availability entry, so a new type cannot ship unread', () => {
  assert.deepEqual([...keys].filter(k => !(k in VISA_AVAILABILITY)), [])
})

test('no availability entry outlives its visa type', () => {
  assert.deepEqual(Object.keys(VISA_AVAILABILITY).filter(k => !keys.has(k)), [])
})

test('channels come from the five the badge can print', () => {
  const allowed = new Set(['online', 'center', 'third', 'on-arrival', 'none-required'])
  for (const [key, channels] of Object.entries(VISA_AVAILABILITY)) for (const c of channels) assert.ok(allowed.has(c), key + ' → ' + c)
})

test('every type without a badge records why, so an empty badge is a decision and not an oversight', () => {
  const empty = Object.entries(VISA_AVAILABILITY).filter(([, channels]) => !channels.length).map(([key]) => key)
  assert.deepEqual(empty.filter(k => !(k in VISA_AVAILABILITY_UNREAD)), [])
  assert.deepEqual(Object.keys(VISA_AVAILABILITY_UNREAD).filter(k => (VISA_AVAILABILITY[k] || []).length), [])
})

test('a type recorded as having no sentence really has none', () => {
  for (const [key, reason] of Object.entries(VISA_AVAILABILITY_UNREAD)) {
    if (reason !== 'no-sentence') continue
    const [gid, tid] = key.split('/')
    const type = VISA_GUIDES.find(g => g.id === gid).types.find(t => t.id === tid)
    assert.equal((type.where || []).length, 0, key + ' is recorded as no-sentence but carries one')
  }
})
