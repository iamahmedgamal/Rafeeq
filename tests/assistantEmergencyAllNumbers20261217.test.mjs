// Muse, 17 Dec 2026: the emergency answer lists every number in both surfaces. It used to cut the list
// at five on the web while the app showed them all, and a person only finds that gap in an emergency.
// The number is pinned here so a quiet return to five fails instead of shipping.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { localSmartAnswer } from '../src/utils/assistantGuidance.js'
import { EMERGENCY } from '../src/data/services.js'

test('the emergency answer lists every number, not the first five', () => {
  assert.equal(EMERGENCY.length, 16, 'the emergency list itself changed; check what the answer should say')
  const answer = localSmartAnswer('أرقام الطوارئ', { emergency: [], services: [], links: [] })
  const bullets = answer.split('\n').filter(line => line.startsWith('•'))
  assert.equal(bullets.length, 16, `the answer listed ${bullets.length} numbers out of ${EMERGENCY.length}`)
  for (const [name, number] of EMERGENCY) assert.ok(answer.includes(`${name}: ${number}`), `${name} is missing from the answer`)
})

test('the same answer in English lists them all too', () => {
  const answer = localSmartAnswer('emergency numbers', { emergency: [], services: [], links: [] })
  const bullets = answer.split('\n').filter(line => line.startsWith('•'))
  assert.equal(bullets.length, 16)
})
