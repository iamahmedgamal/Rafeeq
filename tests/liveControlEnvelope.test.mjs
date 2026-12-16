// 17 Dec 2026: the live-control endpoint answers with { schemaVersion, publishedAt, config }. The client validated the
// envelope instead of the config inside it, so liveConfiguration read an empty cards array and an empty banner and
// returned a valid-but-empty config: every dashboard publish of the live control reached the app as nothing.
import test from 'node:test'
import assert from 'node:assert/strict'
import { liveConfiguration } from '../src/utils/liveControl.js'

const config = {
  schemaVersion: 1,
  cards: [{ id: 'community', hidden: false, title: 'المجتمع', description: '' }],
  banner: { showOnSite: true, text: 'Fictional banner', textEn: '', target: '' }
}
const envelope = { schemaVersion: 1, publishedAt: '2026-12-17T00:00:00.000Z', config }
const unwrap = raw => (raw && typeof raw === 'object' && raw.config ? raw.config : raw)

test('the envelope validates to an empty config if it is not unwrapped', () => {
  const wrong = liveConfiguration(envelope)
  assert.equal(wrong.banner.text, '')
  assert.equal(wrong.cards.length, 0)
})

test('unwrapping the envelope keeps the published banner and cards', () => {
  const right = liveConfiguration(unwrap(envelope))
  assert.equal(right.banner.showOnSite, true)
  assert.equal(right.banner.text, 'Fictional banner')
  assert.equal(right.cards.length, 1)
})

test('a bare config still validates unchanged', () => {
  assert.deepEqual(liveConfiguration(unwrap(config)), liveConfiguration(config))
})
