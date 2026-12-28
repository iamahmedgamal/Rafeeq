import { fileURLToPath as nativeFilePath } from 'node:url'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { build } from 'esbuild'
import { FEE_STATES, feeSourceHref } from '../src/utils/feeState.js'
const require = createRequire(import.meta.url)
const root = path.resolve(nativeFilePath(new URL('..', import.meta.url)))

// The row the app has always drawn, captured before TariffRow existed. A row with no state has to come out of the
// new component byte for byte identical to this, because the data that carries states lands after the build.
const TODAY = '<li class="flex items-start justify-between gap-3 py-2.5 text-xs"><span class="min-w-0 font-bold text-slate-700 dark:text-slate-200">رسم البطاقة</span><span class="shrink-0 text-start font-bold text-brand rf-num dark:text-mint">25 جنيه</span></li>'

async function renderRows(rows) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fee-row-'))
  const entry = `import React from 'react';import {renderToStaticMarkup as render} from 'react-dom/server';
import R from './src/components/TariffRow.jsx';const rows=${JSON.stringify(rows)};
export const htmls=rows.map((r,i)=>render(<R key={i} row={r}/>));`
  const out = path.join(dir, 'rows.cjs')
  await build({ stdin: { contents: entry, resolveDir: root, loader: 'jsx' }, bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic', define: { 'import.meta.env': '{}' }, outfile: out })
  return require(out).htmls
}

// 21 Dec 2026 (Ahmed): this test used to hold that a row with no state renders as a bare amount, exactly as the app
// drew it before states existed. He reversed that: an amount with no badge and no sentence reads exactly like a price
// someone verified, and a number the app cannot vouch for must never look vouched for. A stateless row now renders as
// `unconfirmed` - the state that claims the least - so the rule is kept, in the direction that protects the reader.
test('a row with no state renders as unconfirmed, never as a bare amount', async () => {
  const [html] = await renderRows([{ label: 'رسم البطاقة', fee: '25 جنيه' }])
  assert.notEqual(html, TODAY, 'a stateless row is not drawn as a verified-looking one')
  assert.match(html, /مصدر واحد/, 'it carries the unconfirmed badge')
  assert.match(html, /مصدر واحد ولسه ما اتأكدش/, 'and the sentence that says what it is')
})

// Same decision, same day: an unknown key must not print the wrong badge - it prints the weakest true one instead of
// nothing at all, which is what it used to do.
test('a state the map does not know renders as unconfirmed, not as a wrong badge and not as none', async () => {
  const [html] = await renderRows([{ label: 'رسم البطاقة', fee: '25 جنيه', state: 'invented_by_a_lane' }])
  assert.match(html, /مصدر واحد/, 'the weakest true badge, not a guess at a stronger one')
  assert.doesNotMatch(html, /سعر منشور/, 'it never claims the price is published')
})

test('all ten states exist and each renders its badge and its sentence', async () => {
  // 13 Dec: six states became nine. archived, stale_read and unreadable are the three a reader could not tell apart
  // before: a figure from a saved copy, a figure we read once and cannot re-check, and a page we could not open.
  // 19 Dec: nine became ten. no_fee_by_nature is a service with no fee by what it is (a donation), and it used to
  // print the same «الجهة مش ناشرة» label as a fee that exists and is unpublished, which reads as the opposite.
  assert.deepEqual(Object.keys(FEE_STATES).sort(), ['archived', 'conflict', 'current', 'no_fee_by_nature', 'not_published', 'reported', 'stale_read', 'unconfirmed', 'undated', 'unreadable'])
  const rows = Object.keys(FEE_STATES).map(state => ({ label: 'رسم البطاقة', fee: '25 جنيه', state }))
  const htmls = await renderRows(rows)
  Object.keys(FEE_STATES).forEach((state, i) => {
    assert.match(htmls[i], /data-testid="fee-state-badge"/)
    assert.ok(htmls[i].includes(FEE_STATES[state].badge), `${state} badge`)
    assert.ok(htmls[i].includes(FEE_STATES[state].line), `${state} sentence`)
    assert.ok(htmls[i].includes('25 جنيه'), `${state} keeps the amount`)
  })
})

test('a row carries its own sentence when it has one, and the state default otherwise', async () => {
  const [withText, without] = await renderRows([
    { label: 'رسم', fee: '25 جنيه', state: 'reported', verdictText: 'السعر من تقرير بتاريخ 4 ديسمبر.' },
    { label: 'رسم', fee: '25 جنيه', state: 'reported' }
  ])
  assert.ok(withText.includes('السعر من تقرير بتاريخ 4 ديسمبر.'))
  assert.ok(!withText.includes(FEE_STATES.reported.line))
  assert.ok(without.includes(FEE_STATES.reported.line))
})

test('a row whose source was not reachable offers no link, and a reachable https source does', () => {
  assert.equal(feeSourceHref({ sourceUrl: 'https://example.test/a', sourceReachable: false }), null)
  assert.equal(feeSourceHref({ sourceUrl: 'https://example.test/a' }), 'https://example.test/a')
  assert.equal(feeSourceHref({ sourceUrl: 'http://example.test/a' }), null)
  assert.equal(feeSourceHref({ sourceUrl: '' }), null)
  assert.equal(feeSourceHref(null), null)
})

test('a current price prints the date it holds and names which kind of date it is', async () => {
  const [read, statement, update, none, bad] = await renderRows([
    { label: 'رسم', fee: '25 جنيه', state: 'current', readAt: '2026-12-09' },
    { label: 'رسم', fee: '25 جنيه', state: 'current', sourceDate: '2026-03-10' },
    { label: 'رسم', fee: '25 جنيه', state: 'current', sourceDate: '2026-10-06', sourceDateKind: 'update' },
    { label: 'رسم', fee: '25 جنيه', state: 'current' },
    { label: 'رسم', fee: '25 جنيه', state: 'current', sourceDate: '2026-13-40' }
  ])
  // 13 Dec: the read date is now printed by the row's own sentence, so a row that holds one is checked here too.
  assert.ok(read.includes('9/12/2026'), 'the read date is printed')
  assert.ok(read.includes('قرأناه في'), 'the read date is named as the day we read the page')
  assert.ok(statement.includes('10/3/2026'), 'the statement date is printed')
  assert.ok(statement.includes('مش تاريخ تحديث الصفحة'), 'a statement date is named as a statement')
  assert.ok(update.includes('6/10/2026'), 'the update date is printed')
  assert.ok(update.includes('مكتوب فيها تاريخ تحديث'), 'an update date is named as the page stamp')
  assert.ok(!update.includes('مش تاريخ تحديث الصفحة'), 'an update date is not called a statement')
  assert.ok(!none.includes('بتاريخ تحديث ظاهر'), 'no row claims a visible update date it does not have')
  assert.ok(none.includes(FEE_STATES.current.line), 'a current row with no date says it has none')
  assert.ok(bad.includes(FEE_STATES.current.line), 'a malformed date prints no date rather than a borrowed one')
  assert.ok(!bad.includes('2026'))
})

test('a row with a source renders a tappable link to that page, and keeps working on the old spelling', async () => {
  const [own, legacy, dead, none] = await renderRows([
    { label: 'رسم', fee: '25 جنيه', state: 'undated', source: 'https://example.test/own' },
    { label: 'رسم', fee: '25 جنيه', state: 'undated', sourceUrl: 'https://example.test/legacy' },
    { label: 'رسم', fee: '25 جنيه', state: 'undated', source: 'https://example.test/dead', sourceReachable: false },
    { label: 'رسم', fee: '25 جنيه', state: 'undated' }
  ])
  assert.match(own, /<a data-testid="fee-state-source" href="https:\/\/example\.test\/own"/, 'the row links its own page')
  assert.match(legacy, /href="https:\/\/example\.test\/legacy"/, 'the old spelling still links')
  assert.ok(!dead.includes('<a'), 'a source that could not be opened offers no link')
  assert.ok(!none.includes('<a'), 'a row with no source offers no link')
  assert.ok(own.includes(FEE_STATES.undated.line), 'the sentence stays')
})
