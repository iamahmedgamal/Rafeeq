// 27 Dec 2026: the adhkar bank, held to the same rule as the hadith bank. A formula is only here if its words are
// literally in the collection it cites, at a recorded place — «اللي متأكدش من مصدره ميتنشرش».
import test from 'node:test'
import assert from 'node:assert/strict'
import bank from '../src/data/adhkarSources.json' with { type: 'json' }

const strip = value => String(value).replace(/[\u200e\u200f]/g, '')

test('every formula is the collection\'s own words at the place it records', () => {
  assert.ok(bank.entries.length >= 30, 'the bank is not empty')
  for (const entry of bank.entries) {
    const [start, end] = entry.span
    assert.equal(strip(entry.fullText.slice(start, end)), strip(entry.text), `${entry.source}: the words are not the collection's at that span`)
    assert.ok(entry.text.length < entry.fullText.length, `${entry.source}: the formula is the quote, not the whole hadith`)
    assert.ok(Number.isInteger(entry.corpusNumber) && entry.corpusNumber > 0)
  }
})

test('a formula cites the number it is known by, and keeps where its words actually are', () => {
  for (const entry of bank.entries) {
    assert.match(entry.source, /^صحيح (البخاري|مسلم) \d+[a-z]?$/, `${entry.source}: the citation is not a collection and a number`)
    assert.equal(entry.displayNumber, Number(String(entry.source).match(/(\d+)/)[1]))
    // Muslim's numbering on sunnah.com and in the edition we verify against differ; both are stored, so the
    // citation a reader sees and the place a check can re-derive never drift apart.
    assert.ok(Number.isInteger(entry.corpusNumber))
  }
  assert.ok(bank.entries.some(entry => entry.displayNumber !== entry.corpusNumber), 'the two numbering systems are recorded apart')
})

test('every formula has a category, a repeat count and a grade', () => {
  for (const entry of bank.entries) {
    assert.ok(entry.category && entry.category.length)
    assert.ok(Number(entry.repeat) >= 1)
    assert.ok(entry.grade && entry.grade.length)
  }
})
