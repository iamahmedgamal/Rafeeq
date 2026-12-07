import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')

test('the feedback popup heading is Arabic only', () => {
  assert.match(src, /نافذة التقييم والدعم الدورية<\/p>/)
  assert.doesNotMatch(src, /Feedback Popup/)
})

test('the theme heading does not use a Latin versus', () => {
  assert.match(src, /إدارة السمات والألوان \(مجاني مقابل Pro\)/)
  assert.doesNotMatch(src, /مجاني vs Pro/)
})

test('the build number is labelled in Arabic', () => {
  assert.match(src, /\(بناء \{APP_BUILD\}\)/)
})

test('the product terms that are the name of the thing stay in Latin', () => {
  assert.match(src, /Remote Config/)
  assert.match(src, /GitHub Releases/)
  assert.match(src, /Google Play/)
})
