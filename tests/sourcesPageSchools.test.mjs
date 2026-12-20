import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { SCHOOLS } from '../src/data/schools.js'

// Ahmed, 9 Dec: every source lives on the one page. Schools are the second group after the visas. The page prints each
// built-in school with the page it rests on and the day it was read, and a school with no day says «مفيش تاريخ».
const page = readFileSync(new URL('../src/components/SourcesPage.jsx', import.meta.url), 'utf8')
const iso = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ''))

// 20 December 2026: this test carried the directory's own counts (966 rows, 939 dated, 27 undated, 112 with a page).
// Every row added or retired turned it red and the fix was to edit the number - and the last time it went red it was
// one row that had left. The counts are read from the directory now, and what is asserted is asserted about every row
// (Ahmed, 20 Dec 2026).
test('every school row carries a real reading day or none, and a page it can point to', () => {
  assert.ok(SCHOOLS.length > 0, 'the built-in directory is empty')
  for (const s of SCHOOLS) {
    assert.ok(!s.checkedAt || iso(s.checkedAt), 'a reading day is a real date, never a literal: ' + String(s.name || s.id || ''))
  }
  // The governorate serves its licensed-nursery tables over http only, and that page is the authority for the licence
  // on those rows - so it is the one host allowed to be http. Every other row still needs an https page.
  const HTTP_OK = ['giza.gov.eg']
  const pageOk = s => /^https:\/\//.test(String(s.sourceUrl || s.url || '')) ||
    HTTP_OK.some(host => String(s.sourceUrl || s.url || '').includes(host))
  assert.ok(SCHOOLS.every(pageOk), 'every school has some page: its own or the directory')
})

test('the page reads the schools from the data and invents nothing', () => {
  assert.ok(page.includes("import { SCHOOLS } from '../data/schools.js'"))
  assert.ok(page.includes('data-testid="sources-schools"'))
  assert.ok(page.includes("'مفيش تاريخ'"), 'an undated school says so')
  assert.ok(page.includes("read: isDate(sc.checkedAt) ? String(sc.checkedAt) : ''"), 'the day is the record\'s own')
  assert.ok(page.includes('{!r.own && r.url ?'), 'a school resting on the directory alone is named as that')
  assert.ok(!/20\d\d-\d\d-\d\d/.test(page), 'no date is written into the component')
})
