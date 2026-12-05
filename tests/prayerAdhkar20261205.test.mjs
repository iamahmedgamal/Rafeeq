// Adhkar review (2026-12-05): the set is the app's universal worship content, so it must not carry
// anything Egypt-specific as if it were general, every item must sit in a known category, and the
// everyday items that were missing (bathroom in/out, the morning "أعوذ بكلمات الله التامات") are here
// with their sources.
import test from 'node:test'
import assert from 'node:assert/strict'

const { ADHKAR, ADHKAR_CATS } = await import('../src/data/worship.js')

test('every dhikr sits in a listed category and ids are unique', () => {
  const ids = new Set()
  for (const item of ADHKAR) {
    assert.ok(ADHKAR_CATS.includes(item.cat), `unknown category: ${item.cat}`)
    assert.ok(!ids.has(item.id), `duplicate id: ${item.id}`)
    ids.add(item.id)
    assert.ok(String(item.text || '').trim().length > 0, `empty text: ${item.id}`)
    assert.ok(Number.isInteger(item.count) && item.count > 0, `bad count: ${item.id}`)
    assert.ok(String(item.ref || '').trim().length > 0, `missing source: ${item.id}`)
  }
})

test('no dhikr is pinned to Egypt, Cairo or an Egyptian timezone', () => {
  const pins = ['مصر', 'القاهرة', 'الإسكندرية', 'EET', 'Africa/Cairo']
  for (const item of ADHKAR) {
    const body = `${item.text} ${item.ref || ''}`
    for (const pin of pins) {
      assert.ok(!body.includes(pin), `${item.id} carries "${pin}"`)
    }
  }
})

test('bathroom adhkar are present with their sources', () => {
  const entering = ADHKAR.find(item => item.id === 'd_khala_in')
  const leaving = ADHKAR.find(item => item.id === 'd_khala_out')
  assert.ok(entering, 'missing d_khala_in')
  assert.ok(leaving, 'missing d_khala_out')
  assert.match(entering.text, /الْخُبُثِ وَالْخَبَائِثِ/)
  assert.match(entering.ref, /البخاري/)
  assert.match(leaving.text, /غُفْرَانَكَ/)
  assert.match(leaving.ref, /أبو داود/)
  assert.equal(entering.cat, 'أذكار اليوم والليلة')
  assert.equal(leaving.cat, 'أذكار اليوم والليلة')
})

test('the morning "أعوذ بكلمات الله التامات" is in the morning set, three times, sourced', () => {
  const item = ADHKAR.find(entry => entry.id === 'm_kalimat')
  assert.ok(item, 'missing m_kalimat')
  assert.equal(item.cat, 'أذكار الصباح')
  assert.equal(item.count, 3)
  assert.match(item.text, /أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ/)
  assert.match(item.ref, /مسلم/)
  // the evening wording stays where it was
  const evening = ADHKAR.find(entry => entry.id === 'e_kalimat')
  assert.ok(evening && evening.cat === 'أذكار المساء')
})

test('a prayer state with no known timezone falls back to the phone zone, never Cairo', async () => {
  const { getDatedPrayerState } = await import('../src/utils/worshipHelpers.js')
  const device = Intl.DateTimeFormat().resolvedOptions().timeZone
  const state = getDatedPrayerState({}, [], new Date('2026-12-05T10:00:00Z'))
  assert.equal(state.timezone, device)
  if (device !== 'Africa/Cairo') assert.notEqual(state.timezone, 'Africa/Cairo')
})
