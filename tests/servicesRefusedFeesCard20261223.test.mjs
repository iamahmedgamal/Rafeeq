// P3 (dashboard, 23 Dec 2026): the refused-fees card on the services screen named a number - «{count} خدمة رسومها
// اترفضت» - inside a collapsed <details>, and offered no action: the reader saw a count, had to guess that it opened,
// and then had nowhere to go. The list is open now, and every row carries the one action that answers it: open that
// service, or find it in the catalog by its id when there is nothing to edit.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'

const root = new URL('../', import.meta.url)
const read = p => fs.readFileSync(new URL(p, root), 'utf8')

test('the refused rows are on the screen, not behind a toggle', () => {
  const src = read('src/admin/AdminServices.jsx')
  const at = src.indexOf("title={at('استبدال رسوم مرفوض')}")
  assert.ok(at > -1, 'the card exists')
  const card = src.slice(at, src.indexOf('</Card>', at))
  assert.doesNotMatch(card, /<details/, 'the count is not a toggle any more')
  assert.match(card, /refused\.slice\(0,6\)\.map/, 'the rows are listed')
  assert.match(card, /data-testid="refused-fee-open"/, 'each row has an action')
  assert.match(card, /refused\.length>6/, 'the rest of the list is named, not dropped')
})

test('the action opens the service, and falls back to finding it by id', () => {
  const src = read('src/admin/AdminServices.jsx')
  const fn = src.slice(src.indexOf('const openRefused='), src.indexOf('const choose='))
  assert.match(fn, /rows\.find\(r=>r&&r\.id===row\.id\)/, 'the stored record is looked up')
  assert.match(fn, /choose\(record\)/, 'an editable record opens its editor')
  assert.match(fn, /setSearch\(String\(row\.id\|\|''\)\)/, 'otherwise the catalog search is set to that id')
})

test('every new Arabic string has an English entry', () => {
  const dict = read('src/admin/adminI18nServices.js')
  for (const key of ['افتح الخدمة', ' · {name}', 'و{n} خدمة تانية — افتحها بالبحث بالهوية تحت.']) {
    assert.ok(dict.includes('"' + key + '"'), 'missing entry: ' + key)
  }
})
