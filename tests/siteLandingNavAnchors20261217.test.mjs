import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../src/site/SiteLanding.jsx', import.meta.url), 'utf8')
test('nav #screens link only when mockups render the section', () => {
  assert.match(src, /showMockups && \['#screens'/)
  assert.match(src, /\{showMockups && <section id="screens"/)
})
test('nav #support link only when support section renders', () => {
  assert.match(src, /landingShowSupport !== false[^\]]*\['#support'/)
  assert.match(src, /\{showSupport && <section id="support"/)
})
test('hero ghost link to #screens is conditional too', () => {
  assert.match(src, /\{showMockups && <a href="#screens" className="rs-ghost"/)
})
