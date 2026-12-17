// The calculation method of every country must come from a published scope, not from whatever the
// provider answered for that country's coordinates. These tests hold the three rules the screen
// depends on: a country opens on its own body (or a regional one that names it), the picker never
// offers another country's authority, and a country with no body reads as a default.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const { PRAYER_COUNTRIES, prayerCountry } = await import('../src/data/prayerCountries.js')
const { METHOD_SCOPE, methodsForCountry, defaultMethodForCountry, isPublishedForCountry } = await import('../src/data/prayerMethodScope.js')
const { PRAYER_METHODS_AR } = await import('../src/utils/prayerCalendar.js')

const national = id => Array.isArray(METHOD_SCOPE[id]?.countries) ? METHOD_SCOPE[id].countries : null

test('no country opens on another country\'s authority', () => {
  for (const { code, method } of PRAYER_COUNTRIES) {
    const scope = national(method)
    if (!scope) continue // a worldwide method names no country, so it cannot be a foreign claim
    assert.ok(scope.includes(code), `${code} opens on method ${method}, which is published for ${scope.join(',')}`)
  }
})

test('the picker never offers a foreign authority', () => {
  for (const { code } of PRAYER_COUNTRIES) {
    for (const id of methodsForCountry(code)) {
      const scope = national(id)
      if (!scope) continue
      assert.ok(scope.includes(code), `${code} is offered method ${id}, published for ${scope.join(',')}`)
    }
  }
})

test('every row is on its own default, and Egypt keeps the Egyptian authority', () => {
  for (const { code, method } of PRAYER_COUNTRIES) {
    assert.equal(method, defaultMethodForCountry(code), `${code} is not on its default method`)
    assert.ok(PRAYER_METHODS_AR[method], `${code} method ${method} has no Arabic label`)
  }
  assert.equal(prayerCountry('EG').method, 5)
  assert.equal(prayerCountry('MY').method, 17)
  assert.equal(prayerCountry('BH').method, 8)
  assert.equal(prayerCountry('OM').method, 8)
  assert.equal(prayerCountry('AU').method, 3)
  assert.equal(prayerCountry('SA').method, 4)
})

test('23 countries carry a published body and the other 227 read as a default', () => {
  const published = PRAYER_COUNTRIES.filter(({ code, method }) => isPublishedForCountry(code, method))
  assert.equal(published.length, 23, published.map(r => r.code).join(','))
  assert.equal(PRAYER_COUNTRIES.length - published.length, 227)
  // A worldwide method is never a published body for a country: that is what keeps the screen from
  // printing the provider's answer as a fact about the place.
  assert.equal(isPublishedForCountry('AU', 3), false)
  assert.equal(isPublishedForCountry('AU', 20), false)
  assert.equal(isPublishedForCountry('DE', 12), false)
})

test('the screen prints a method only when it is published for that country', () => {
  const src = readFileSync(new URL('../src/components/Worship.jsx', import.meta.url), 'utf8')
  assert.match(src, /isPublishedForCountry\(methodCountry, shownMethodId\)/)
  assert.match(src, /const methodPhrase = methodPublished \? prayerMethodLabel\(prayers\?\.method\) : wt\(\"افتراضية/)
  assert.match(src, /methodsForCountry\(methodCountry\)/)
  // The panel offers what the scope allows and nothing else: no hardcoded method id list.
  assert.doesNotMatch(src, /methodChoices\s*=\s*\[/)
})
