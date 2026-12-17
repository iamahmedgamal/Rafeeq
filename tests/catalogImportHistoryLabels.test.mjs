// What the import screen says about a batch: the history row shows a date a person can read and the size of the
// batch, each batch card says what it holds, and a preview that stopped early says where it stopped instead of
// looking like the whole file.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const panel = fs.readFileSync(new URL('../src/admin/AdminCatalogImport.jsx', import.meta.url), 'utf8')

test('the history row shows a readable date, not the stored timestamp', () => {
  assert.ok(!panel.includes('>{row.at}<'), 'the raw ISO timestamp is not a date a person can read')
  assert.ok(panel.includes('arDateTime(row.at,{lang})'), 'the history row formats the batch time')
  // The bundled-route date on this screen used to print dd/mm/yyyy through dmy(); the dashboard now spells every
  // date out (Muse's review, item 15), so the file imports arDate in its place. The guard still checks that the
  // dates on this screen come from the shared date helpers and never from the stored value itself.
  assert.ok(panel.includes("import { arDate, arDateTime } from '../utils/dateFormat.js'"))
})

test('the history row names how many rows the batch holds', () => {
  assert.match(panel, /at\('\{stage\} · \{count\} صف',\{stage:\(\{review:at\('مستنية المراجعة'\),published:at\('منشورة'\),rejected:at\('مرفوضة'\),rolled_back:at\('اتعمل تراجع'\)\}\)\[row\.stage\]\|\|'',count:row\.entries\.length\}\)/)
})

test('each batch card says how many rows it holds and how many are picked', () => {
  assert.match(panel, /at\('دفعة مراجعة \{n\} — \{rows\} صف، \{selected\} مختار للنشر',\{n:index\+1,rows:draft\.records\.length,selected:draft\.selected\.length\}\)/)
})

test('the preview message counts what the file produced', () => {
  assert.ok(panel.includes("at('المعاينة جاهزة: {rows} صف في {batches} دفعة"))
  assert.ok(panel.includes('و{selected} منهم مختارين للنشر'))
})

test('a preview that stopped early says where it stopped', () => {
  assert.ok(panel.includes('المعاينة وقفت عند {previewed} من {parsed} صف'), 'a partial preview must not read as the whole file')
  assert.ok(panel.includes('previewed=Math.min(rows.length,offset+25)'), 'the stop point is the last batch that came back')
})

test('the error report names how many rows it holds and only appears when there are some', () => {
  assert.ok(panel.includes("at('تقرير الأخطاء ({count})',{count:errorRows.length})"))
  assert.ok(panel.includes('!!errorRows.length&&<Button'), 'a report button with nothing to report is not shown')
})
