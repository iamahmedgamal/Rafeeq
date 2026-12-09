import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { SCHOOLS } from '../src/data/schools.js'

// Ahmed, 9 Dec: every source lives on the one page. Schools are the second group after the visas. The page prints each
// built-in school with the page it rests on and the day it was read, and a school with no day says «مفيش تاريخ».
const page = readFileSync(new URL('../src/components/SourcesPage.jsx', import.meta.url), 'utf8')
const iso = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ''))

test('the school counts are pinned to the data: every school is a row, and only the dated ones are counted dated', () => {
  assert.equal(SCHOOLS.length, 133, 'the built-in directory holds 133 schools')
  assert.equal(SCHOOLS.filter(s => iso(s.checkedAt)).length, 91, '91 carry a reading day')
  assert.equal(SCHOOLS.filter(s => !iso(s.checkedAt)).length, 42, 'and 42 have none')
  assert.equal(SCHOOLS.filter(s => /^https:\/\//.test(String(s.sourceUrl || ''))).length, 102, '102 have a page of their own')
  assert.ok(SCHOOLS.every(s => /^https:\/\//.test(String(s.sourceUrl || s.url || ''))), 'every school has some page: its own or the directory')
})

test('the page reads the schools from the data and invents nothing', () => {
  assert.ok(page.includes("import { SCHOOLS } from '../data/schools.js'"))
  assert.ok(page.includes('data-testid="sources-schools"'))
  assert.ok(page.includes("'مفيش تاريخ'"), 'an undated school says so')
  assert.ok(page.includes("read: isDate(sc.checkedAt) ? String(sc.checkedAt) : ''"), 'the day is the record\'s own')
  assert.ok(page.includes('{!r.own && r.url ?'), 'a school resting on the directory alone is named as that')
  assert.ok(!/20\d\d-\d\d-\d\d/.test(page), 'no date is written into the component')
})
