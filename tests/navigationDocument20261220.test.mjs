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

test('the server refuses the same four things the app refuses', async () => {
  const { validatePublication, publicationProblem } = await import('../server/_publishedSettings.js')
  assert.deepEqual(validatePublication('navigation', { tabs: ['home', 'transit'] }), { tabs: ['home', 'transit'] })
  assert.equal(validatePublication('navigation', { tabs: ['services', 'transit'] }), null, 'no home')
  assert.equal(validatePublication('navigation', { tabs: ['home', 'nope'] }), null, 'unknown tab')
  assert.equal(validatePublication('navigation', { tabs: ['home', 'home'] }), null, 'repeated tab')
  assert.equal(validatePublication('navigation', { tabs: ['home'] }), null, 'one tab is not a bar')
  assert.match(publicationProblem('navigation', { tabs: ['services', 'transit'] }), /الرئيسية/)
})

test('the editor previews before it publishes, and publishes through the shared settings path', () => {
  const editor = read('src/admin/AdminAppNavigation.jsx')
  assert.match(editor, /data-testid="navigation-preview"/, 'a preview the person can see before saving')
  assert.match(editor, /action: 'publish_settings', kind: 'navigation'/, 'the same publish path as the other documents')
  assert.match(editor, /normalizeNavigationDocument\(value\)/, 'the screen refuses an invalid bar before offering to publish')
  assert.match(read('src/admin/AdminAppContent.jsx'), /<AdminAppNavigation lang=\{lang\}\/>/)
})

test('the rules let the app read the document, and only the API write it', () => {
  const rules = read('firestore.rules')
  // The settings read clause names its public documents first and asks can('settings') last, so the line is found by
  // what it contains, not by the order of the two clauses.
  const readLine = rules.split('\n').find(line => line.includes('allow read:') && line.includes("can('settings')") && line.includes("id == 'pricing'"))
  assert.ok(readLine, 'the settings read rule is there')
  assert.match(readLine, /'navigation'/, 'the app cannot read settings/navigation without this, and the whole feature is a silent no-op')
  const writeLine = rules.split('\n').find(line => line.includes('allow write: if id in ['))
  assert.doesNotMatch(writeLine, /'navigation'/, 'a direct client write would skip the server validation')
  const versionLine = rules.split('\n').find(line => line.includes('match /settings/{id}/versions/{version}'))
  assert.match(versionLine, /'navigation'/, 'the editor reads the version history through this line')
})

test('a hidden tab keeps its row, so hiding is not a one-way door', () => {
  const editor = read('src/admin/AdminAppNavigation.jsx')
  assert.match(editor, /setOrder\(\[\.\.\.shownOrder, \.\.\.NAVIGATION_TABS\.filter/)
})

test('a published navigation order lands in minutes, and an absent document is not remembered as absent', async () => {
  const src = read('src/utils/publishedConfig.js')
  const shortTtl = (src.match(/export const SHORT_TTL_KINDS = Object\.freeze\(\[([^\]]*)\]\)/) || [])[1] || ''
  assert.match(shortTtl, /'navigation'/, 'navigation is the kind the dashboard is watched for')
  // 21 Dec 2026: five minutes cost 36 reads an hour per open device on three small documents, so the window is thirty.
  // The incident this test was written for - a published order sat unseen - still holds at thirty minutes.
  assert.match(src, /export const SHORT_TTL_MS = 30 \* 60e3/)
  assert.match(src, /now - at < oneShotTtlMs\(kind\)/, 'the window is per kind, not one six-hour window for everything')
  assert.match(src, /if\(result\) localStorage\.setItem\(key,JSON\.stringify\(result\)\); else localStorage\.removeItem\(key\)/, 'an absent document must not be stored and stamped fresh')
  assert.match(src, /return Boolean\(result\)/, 'only a document that validated marks the copy fresh')
  assert.match(src, /SHORT_TTL_KINDS\.includes\(kind\)&&!oneShotFresh\(kind\)|!SHORT_TTL_KINDS\.includes\(kind\)\|\|oneShotFresh\(kind\)/, 'coming back to the app asks the document again once the five minutes are up')
})
