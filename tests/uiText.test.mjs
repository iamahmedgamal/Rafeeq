import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { UI_TEXT, uiTextKeys, uiTextMax, uiTextMap, uiTextValue, uiTextIssue } from '../src/utils/uiText.js'
import { validateOverrideItem, upsertContentItem, validateAppContentPublication, normalizeAppContent } from '../src/utils/appContent.js'

const KEY = 'report-send-button'
const shipped = UI_TEXT[KEY]

test('every shipped string is a real sentence with a key the dashboard can address', () => {
  assert.ok(uiTextKeys.length >= 12)
  for (const key of uiTextKeys) {
    assert.match(key, /^[A-Za-z0-9_-]{1,64}$/, `${key} is not a safe id`)
    assert.equal(typeof UI_TEXT[key], 'string')
    assert.ok(UI_TEXT[key].trim().length > 1, `${key} is empty`)
    assert.equal(uiTextMax(key), UI_TEXT[key].length)
  }
  assert.equal(uiTextMax('no-such-key'), 0)
})

// Which screen owns each key, by prefix. A key whose screen does not read it is a key nobody can see change.
const OWNERS = { report: 'src/components/RateReport.jsx', tour: 'src/components/SectionTutorial.jsx', goals: 'src/components/Goals.jsx', cards: 'src/components/CardsGallery.jsx', places: 'src/components/Places.jsx', offices: 'src/components/OfficesDirectory.jsx', family: 'src/components/Family.jsx', ai: 'src/components/AiAssistant.jsx', products: 'src/components/ProductsDirectory.jsx', ct: 'src/components/CommunityTransit.jsx', walkthrough: 'src/App.jsx', logo: 'src/App.jsx' }

// 10 Dec 2026 (Ahmed, item 13): a product row stopped printing where its data came from, and the label that names the
// source is read by the sources page now. Every other products- key is still the directory screen's copy.
const OWNER_OVERRIDES = { 'products-data-source': 'src/components/SourcesPage.jsx' }
test('every key the dashboard can edit is a string its own screen actually reads', () => {
  const sources = {}
  for (const key of uiTextKeys) {
    const prefix = key.split('-')[0]
    const owner = OWNER_OVERRIDES[key] || OWNERS[prefix]
    assert.ok(owner, `${key} has no owning screen`)
    sources[owner] ??= readFileSync(new URL('../' + owner, import.meta.url), 'utf8')
    assert.ok(sources[owner].includes(`'${key}'`), `${key} is not read by ${owner}`)
  }
})

test('nothing that carries a figure or an identifier is rewritable from the dashboard', () => {
  for (const key of uiTextKeys) {
    assert.doesNotMatch(UI_TEXT[key], /[0-9\u0660-\u0669]/, `${key} carries a number`)
    assert.doesNotMatch(UI_TEXT[key], /[A-Za-z]{3,}/, `${key} carries a word of Latin text`)
  }
})

test('a shorter value is accepted and keeps the rest of the document', () => {
  const other = validateOverrideItem({ kind: 'uiText', itemId: 'report-sent-status', patch: { text: 'وصلنا' } })
  const shorter = validateOverrideItem({ kind: 'uiText', itemId: KEY, patch: { text: 'ابعت' } })
  assert.equal(shorter.patch.text, 'ابعت')
  const { items } = upsertContentItem([other], { kind: 'uiText', itemId: KEY, patch: { text: 'ابعت' } })
  assert.equal(items.length, 2)
  assert.equal(items.find(i => i.itemId === KEY).patch.text, 'ابعت')
})

test('a value longer than the string it replaces is refused, and so is a value at exactly the cap plus one', () => {
  assert.equal(validateOverrideItem({ kind: 'uiText', itemId: KEY, patch: { text: 'ا'.repeat(shipped.length + 1) } }), null)
  const atCap = validateOverrideItem({ kind: 'uiText', itemId: KEY, patch: { text: 'ا'.repeat(shipped.length) } })
  assert.equal(atCap.patch.text.length, shipped.length)
})

test('a key nobody reads, an empty value, a placeholder and markup are all refused', () => {
  assert.equal(validateOverrideItem({ kind: 'uiText', itemId: 'report-invented', patch: { text: 'أي كلام' } }), null)
  assert.equal(validateOverrideItem({ kind: 'uiText', itemId: KEY, patch: { text: '   ' } }), null)
  assert.equal(validateOverrideItem({ kind: 'uiText', itemId: KEY, patch: { text: '{count} بلاغ' } }), null)
  assert.equal(validateOverrideItem({ kind: 'uiText', itemId: KEY, patch: { text: '<b>ابعت</b>' } }), null)
  assert.equal(validateOverrideItem({ kind: 'uiText', itemId: KEY, patch: { other: 'ابعت' } }), null)
})

test('the issue rule and the writer agree', () => {
  assert.equal(uiTextIssue(KEY, shipped), '')
  assert.equal(uiTextIssue(KEY, 'ابعت'), '')
  assert.equal(uiTextIssue(KEY, 'ا'.repeat(shipped.length + 1)), 'too-long')
  assert.equal(uiTextIssue(KEY, ''), 'empty')
  assert.equal(uiTextIssue(KEY, '{}'), 'placeholder')
  assert.equal(uiTextIssue('nope', 'ابعت'), 'unknown-key')
})

test('a document carrying an edited string publishes', () => {
  const doc = { schemaVersion: 1, items: [{ kind: 'uiText', itemId: KEY, patch: { text: 'ابعت' } }] }
  assert.ok(validateAppContentPublication(doc))
  assert.equal(validateAppContentPublication({ schemaVersion: 1, items: [{ kind: 'uiText', itemId: 'report-invented', patch: { text: 'ابعت' } }] }), null)
})

test('the screen shows the published value, and falls back to the shipped text when there is none', () => {
  const doc = normalizeAppContent({ schemaVersion: 1, items: [{ kind: 'uiText', itemId: KEY, patch: { text: 'ابعت' } }] })
  assert.equal(uiTextValue(doc, KEY), 'ابعت')
  assert.equal(uiTextValue(doc, 'report-sent-status'), UI_TEXT['report-sent-status'])
  assert.equal(uiTextValue(null, KEY), shipped)
  assert.equal(uiTextMap({ items: [{ kind: 'uiText', itemId: KEY, patch: { text: '' } }] })(KEY), shipped)
  assert.equal(uiTextMap({ items: [{ kind: 'uiText', itemId: KEY, patch: {} }] })(KEY), shipped)
})

test('an override for a key that is not on the screen never reaches it', () => {
  const doc = normalizeAppContent({ schemaVersion: 1, items: [{ kind: 'uiText', itemId: 'report-invented', patch: { text: 'أي كلام' } }] })
  assert.deepEqual(doc.items, [])
  assert.equal(uiTextValue(doc, 'report-invented'), '')
})
