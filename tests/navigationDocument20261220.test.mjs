// 20 Dec 2026: the app's tab bar was five hardcoded ids. It now reads settings/navigation, with the code list as the
// floor. A navigation document may reorder and hide tabs; it may never remove the way home or name a tab that does not
// exist, because a tab bar without home is a broken app, not a preference.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { appTabIds, normalizeNavigationDocument, NAVIGATION_TABS } from '../src/utils/navigationDocument.js'

const read = rel => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8')

test('no document, or a broken one, keeps the five tabs the app ships with', () => {
  assert.deepEqual(appTabIds(null), NAVIGATION_TABS)
  assert.deepEqual(appTabIds({}), NAVIGATION_TABS)
  assert.deepEqual(appTabIds({ tabs: [] }), NAVIGATION_TABS)
  assert.deepEqual(appTabIds({ tabs: 'home' }), NAVIGATION_TABS)
  assert.equal(normalizeNavigationDocument({ tabs: ['home', 'nope'] }), null, 'an unknown tab is refused')
  assert.equal(normalizeNavigationDocument({ tabs: ['services', 'transit'] }), null, 'no way home is refused')
  assert.equal(normalizeNavigationDocument({ tabs: ['home', 'home'] }), null, 'a repeated tab is refused')
  assert.equal(normalizeNavigationDocument({ tabs: ['home', 'services', 'transit', 'worship', 'profile', 'home'] }), null)
})

test('a usable document sets the order, and hidden tabs still keep home', () => {
  assert.deepEqual(appTabIds({ tabs: ['home', 'transit', 'profile'] }), ['home', 'transit', 'profile'])
  assert.deepEqual(appTabIds({ tabs: [{ id: 'home' }, { id: 'services' }] }), ['home', 'services'])
  const hideServices = id => id !== 'services'
  assert.deepEqual(appTabIds({ tabs: ['home', 'services', 'transit'] }, hideServices), ['home', 'transit'])
  assert.deepEqual(appTabIds(null, () => false), ['home'], 'a filter that hides everything cannot empty the bar')
})

test('the app reads the document and keeps the code list as the floor', () => {
  const app = read('src/App.jsx')
  assert.match(app, /usePublishedConfig\('navigation',normalizeNavigationDocument\)/)
  assert.match(app, /appTabIds\(navDocument,visible\)/)
  assert.ok(read('src/utils/publishedConfig.js').includes("'navigation'"), 'navigation is a one-shot config kind')
})
