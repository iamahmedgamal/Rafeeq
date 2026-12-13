import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { SCHOOLS } from '../src/data/schools.js'

// Ahmed, 9 Dec: every source lives on the one page. Schools are the second group after the visas. The page prints each
// built-in school with the page it rests on and the day it was read, and a school with no day says «مفيش تاريخ».
const page = readFileSync(new URL('../src/components/SourcesPage.jsx', import.meta.url), 'utf8')
const iso = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ''))

test('the school counts are pinned to the data: every school is a row, and only the dated ones are counted dated', () => {
  // The count follows the data: the governorate's official nursery tables took the 192 licensed rows to 692, so the
  // directory holds 966 rows now. What this guards is unchanged: every row in the data is a row on the page.
  assert.equal(SCHOOLS.length, 966, 'the built-in directory holds 966 rows: 133 schools, 141 Hadanty nurseries and 692 licensed nursery rows')
  // 10 Dec: 15 of the undated rows were opened in a browser and matched to their own page, so they carry a reading day
  // now (424 + 15 = 439) and 10 of them gained the page they were read from (102 + 10 = 112). Two of the fifteen are
  // English-titled schools whose own page names them and prints the address the row already holds (MHIS, St Fatima).
  // 939 = the 439 above plus the 500 rows the official nursery file brought with its own reading day.
  assert.equal(SCHOOLS.filter(s => iso(s.checkedAt)).length, 939, '939 carry a reading day')
  assert.equal(SCHOOLS.filter(s => !iso(s.checkedAt)).length, 27, 'and 27 have none')
  assert.equal(SCHOOLS.filter(s => /^https:\/\//.test(String(s.sourceUrl || ''))).length, 112, '112 have a page of their own')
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
