import test from 'node:test'
import assert from 'node:assert/strict'
import { BUILTIN } from '../src/data/services.js'

// Every service on the screen answers the fee question out loud. A service that carries no fee row says nothing at
// all, and a reader cannot tell that silence from a screen that has not loaded: it has to name the page it read and
// say that page publishes no amount. This test is the rule, not a snapshot of today's rows.
const DIGIT = /[0-9\u0660-\u0669\u06F0-\u06F9]/
const isReference = s => s.noDocs === 'reference'

test('every service either prints a fee with its page, or says no page publishes one', () => {
  const silent = []
  for (const s of BUILTIN) {
    if (isReference(s)) continue
    const fees = Array.isArray(s.fees) ? s.fees : []
    if (!fees.length) silent.push(`${s.id}: no fee row`)
    for (const f of fees) {
      const price = String(f.price || '').trim()
      if (f.state === 'not_published') {
        assert.equal(price, '', `${s.id}: a stated absence carries no price`)
        assert.ok(String(f.verdictText || '').trim() !== '', `${s.id}: a stated absence says so in verdictText`)
        assert.match(String(f.source || ''), /^https:\/\//, `${s.id}: the no-fee row names the page it read`)
        const readDay = String(s.feesReadAt || '') + ' ' + String(f.note || '') + ' ' + String(f.verdictText || '') + ' ' + JSON.stringify(s.fieldProvenance || {})
        // 09/12/2026: the day a reader sees is written in words, so the words form counts as the read day too.
    assert.match(readDay, /(\d{4}-\d{2}-\d{2})|(\d{1,2}\/\d{1,2}\/\d{4})|(\d{1,2} [^ ]+ 20\d{2})/, `${s.id}: the service carries the day its fee page was read`)
        continue
      }
      if (price) {
        assert.match(String(f.source || ''), /^https:\/\//, `${s.id}: a fee with a figure names an openable page`)
        assert.ok(['official', 'news'].includes(f.sourceKind), `${s.id}: a fee with a figure says what kind of page it is`)
        continue
      }
      // A row that carries neither a figure nor a stated absence is the silence this test exists to stop.
      assert.ok(String(f.verdictText || '').trim() !== '', `${s.id}: a row without a figure must state why`)
    }
  }
  assert.deepEqual(silent, [], `services that say nothing about their fee: ${silent.join(', ')}`)
})

test('a fee field is not left flagged once the page has been read', () => {
  const flagged = BUILTIN.filter(s => !isReference(s) && (s.unresolvedFields || []).includes('fees') && (s.fees || []).some(f => String(f.price || '').trim() && f.state !== 'not_published'))
  assert.deepEqual(flagged.map(s => s.id), [], 'a service that prints a figure never keeps its fee field flagged as unresolved')
})

test('the passport numbers stand on the ministry page, read on 9 ديسمبر 2026', () => {
  for (const id of ['passport', 'passport-renew']) {
    const s = BUILTIN.find(x => x.id === id)
    assert.ok(s, id)
    assert.ok(!(s.unresolvedFields || []).includes('fees'), `${id}: the figures are published, so the fee field is closed`)
    assert.equal(s.feesReadAt, '2026-12-09', `${id}: the day the page was read`)
    assert.ok(s.checkedFields.includes('published-fee-figures-rechecked-2026-12-09'))
    for (const f of s.fees) {
      assert.match(String(f.source || ''), /^https:\/\/moi\.gov\.eg\/passports\//, `${id}: every figure names the passport page`)
      assert.equal(f.state, 'undated', `${id}: the page prints no publish date, so the figure is dated, not confirmed current`)
    }
    assert.ok(s.fees.some(f => /705/.test(f.price)), `${id}: the 705 figure is on the row`)
    if (id === 'passport') assert.ok(s.fees.some(f => /1,155/.test(f.price)), 'the replacement figure is on the issuance row')
  }
})
