import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../src/AdminCommunity.jsx', import.meta.url), 'utf8')

// The Pro grant button read «تفعيل Pro 30ي»: a word cut in half on a button that hands out a paid month.
test('the Pro grant button says its whole sentence', () => {
  assert.match(src, /\{at\('تفعيل Pro 30 يوم'\)\}<\/button>/, 'the button reads 30 يوم')
  assert.equal(src.includes('تفعيل Pro 30ي'), false, 'the cut word is gone')
})

// «تحميل80 في الدفعة» reads as one word. A number next to Arabic needs the space the reader expects.
test('no Arabic word is glued to a number', () => {
  const glued = []
  const lines = src.split('\n')
  lines.forEach((line, index) => {
    const match = line.match(/[\u0600-\u06FF]\d|\d[\u0600-\u06FF]/)
    if (match) glued.push(`${index + 1}: ${match[0]}`)
  })
  assert.deepEqual(glued, [], 'every number sits apart from the word beside it')
})

// The comment log printed «التعليقات المحمّلة: 0» while it was still loading, and again after a failed read.
test('the comment count names its state instead of printing a zero', () => {
  assert.match(src, /commentHistory\[p\.id\]\.busy\?at\('التعليقات المحمّلة: لسه ما اتقرأتش'\)/, 'a loading log says it is unread')
  assert.match(src, /commentHistory\[p\.id\]\.error\?at\('التعليقات المحمّلة: مش متاحة'\)/, 'a failed read says the count is unavailable')
  assert.match(src, /at\('التعليقات المحمّلة: \{count\}',\{count:commentHistory\[p\.id\]\.rows\?\.length\|\|0\}\)/, 'a landed read prints its count')
})
