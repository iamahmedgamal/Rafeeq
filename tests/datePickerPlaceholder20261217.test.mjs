// 2026-12-17: the dashboard in English still showed «يوم/شهر/سنة» inside every date field, because the picker's
// empty-state text ignored the `lang` prop it already receives. The grid's month and weekday names are the same
// kind of gap and are next; this pins the placeholder that a reader sees before opening anything.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../src/components/ui/DatePicker.jsx', import.meta.url), 'utf8')

test('the date picker placeholder follows the language it is given', () => {
  assert.match(src, /lang = 'ar'/, 'the picker no longer takes a language')
  assert.match(src, /lang === 'en' \? 'dd\/mm\/yyyy' : 'يوم\/شهر\/سنة'/, 'the empty-state text ignores the language')
})
