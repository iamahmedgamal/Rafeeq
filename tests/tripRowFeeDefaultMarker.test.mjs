import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { transform } from 'esbuild'
import * as fees from '../src/utils/fees.js'

const { tripFeeLine } = fees
const read = rel => fs.readFileSync(new URL('../' + rel, import.meta.url), 'utf8')

// The note under the trips total says the figure is estimated «حسب الفئة اللي اخترتها», but a service with several
// fee rows defaults to the first one (feePick[service] || 0) without the reader choosing anything. The default is
// real, so the note keeps its meaning; the row is what has to say the category in force is the default one.
const REPORTED = { label: 'عادية', price: '50', state: 'reported', sourceUrl: 'https://www.vetogate.com/5756380', sourceDate: '2026-10-24' }

test('the row says the category is the default when none was picked', () => {
  assert.match(tripFeeLine(REPORTED, true), /الفئة الافتراضية/)
  assert.ok(!tripFeeLine(REPORTED).includes('الفئة الافتراضية'), 'a picked category is not called a default')
  assert.ok(!tripFeeLine(REPORTED, false).includes('الفئة الافتراضية'))
})

test('the add records whether a category was picked, and the row reads it', () => {
  const src = read('src/App.jsx')
  assert.ok(src.includes('feePicked:feePick[s.id]!=null'), 'the trip entry remembers whether the fee was picked')
  assert.ok(src.includes('tripFeeLine(f,t.feePicked===false&&feesOf(s,v).length>1)'), 'the row marks a default only where a choice existed')
})

test('the note under the total keeps its meaning', () => {
  const src = read('src/App.jsx')
  assert.ok(src.includes('الرقم تقديري حسب الفئة اللي اخترتها، والأسعار بتتغير فراجعها قبل الدفع.'), 'the note is unchanged')
})

test('App.jsx still parses as JSX with the default marker', async () => {
  await transform(read('src/App.jsx'), { loader: 'jsx' })
})
