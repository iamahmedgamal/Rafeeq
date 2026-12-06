import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { qiblaPermissionPlan } from '../src/utils/qiblaCard.js'

// iOS refuses a motion-permission request that does not come from a gesture. Asking in the mount effect turns
// that refusal into a permanent "denied", and the card then tells the person their permission is off for an app
// that never asked. The ask belongs behind a button, and the card has to have a state for "not asked yet".
test('the plan says when a device has to be asked from a tap', () => {
  assert.equal(qiblaPermissionPlan({ hasApi: true, needsGesture: true }), 'ask-on-tap')
  assert.equal(qiblaPermissionPlan({ hasApi: true, needsGesture: false }), 'listen')
  assert.equal(qiblaPermissionPlan({ hasApi: false, needsGesture: false }), 'unsupported')
})

test('the card asks from a button and not from the mount effect', () => {
  const src = fs.readFileSync(new URL('../src/components/QiblaCard.jsx', import.meta.url), 'utf8')
  const start = src.indexOf('useEffect(')
  const effect = src.slice(start, src.indexOf('\n  }, [', start))
  assert.ok(effect.length > 100, 'the mount effect was found')
  assert.ok(!effect.includes('requestPermission'), 'the mount effect never asks for permission')
  assert.ok(src.includes('فعّل البوصلة'), 'the card carries the button that asks')
  assert.ok(src.indexOf('requestPermission') > src.indexOf('فعّل البوصلة'), 'the ask sits behind the button')
})
