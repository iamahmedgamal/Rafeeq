// «بطاقات الأيام اللي فاتت» بتعرض اليوم اللي البطاقة نزلت فيه. اليوم ده بيتكتب بكلام زي باقي شاشات
// التطبيق («5 ديسمبر 2026»)، مش 2026-12-05 ومش 05/12/2026 — قاعدة 9 ديسمبر: مفيش يوم بيتطبع أرقام.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { arDate } from '../src/utils/dateFormat.js'

const gallery = fs.readFileSync(new URL('../src/components/CardsGallery.jsx', import.meta.url), 'utf8')

test('the archive prints the served day in words, not as numbers', () => {
  assert.match(gallery, /import \{ arDate \} from '\.\.\/utils\/dateFormat'/, 'the gallery does not use the word date')
  assert.match(gallery, /<time dateTime=\{day\} dir="ltr">\{arDate\(day\)\}<\/time>/, 'the archive still prints the machine day')
  assert.doesNotMatch(gallery, /<time dateTime=\{day\} dir="ltr">\{day\}<\/time>/, 'the raw ISO day is still on screen')
  assert.doesNotMatch(gallery, /\bisoToDmy\b/, 'a numeric day slipped back in')
})

test('the day the row was written is the day it shows, in words', () => {
  assert.equal(arDate('2026-12-05'), '5 ديسمبر 2026')
  assert.equal(arDate('2026-01-31'), '31 يناير 2026')
  assert.equal(arDate(''), '')
})
