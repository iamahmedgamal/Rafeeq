// The radar screen printed counts for lists nobody had read: «محمّل 0 سجل» per list, four zeros across the workflow
// funnel, and «0 من 0 محمّل» over a queue that had not been fetched. A zero there reads as "there is nothing to
// review", which is the opposite of "not read yet". Each one now names its state, and a funnel missing one list
// says it is partial instead of counting what it has.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { funnelReadState, pageReadState } from '../src/admin/radarReadState.js'

const source = readFileSync(new URL('../src/AdminRadar.jsx', import.meta.url), 'utf8')

test('a page has no count until its read answers', () => {
  assert.equal(pageReadState(undefined), 'loading')
  assert.equal(pageReadState({}), 'loading')
  assert.equal(pageReadState({ state: 'loading' }), 'loading')
  assert.equal(pageReadState({ state: 'ready', count: 3 }), 'counted')
  assert.equal(pageReadState({ state: 'error' }), 'unread')
})

test('rows that survived a failed refresh still count, because they are on the screen', () => {
  assert.equal(pageReadState({ state: 'error', count: 12 }), 'counted')
})

test('the funnel is whole only when both of its lists were read', () => {
  assert.equal(funnelReadState({ readState: 'loading', readErrors: [] }), 'loading')
  assert.equal(funnelReadState({ readState: 'ready', readErrors: [] }), 'ready')
  assert.equal(funnelReadState({ readState: 'ready', readErrors: ['طابور المراجعة'] }), 'partial')
  assert.equal(funnelReadState({ readState: 'ready', readErrors: ['أ', 'ب', 'ج'], listCount: 3 }), 'unread', 'nothing was read at all')
  assert.equal(funnelReadState(), 'loading')
})

test('the per-list count says جاري or لسه ما اتقراش instead of zero', () => {
  assert.ok(!source.includes("{pageState[name]?.count||0}</bdi> سجل:"), 'no zero for a list nobody fetched')
  assert.match(source, /st==='counted'\?<>\{at\('محمّل'\)\} <bdi className="rf-num">\{pageState\[name\]\.count\|\|0\}<\/bdi> \{at\('سجل: \{label\}\.',\{label:at\(RADAR_LISTS\[name\]\.label\)\}\)\}/, 'a read list prints its count')
  assert.match(source, /at\('لسه ما اتقراش'\)\}: \{at\('\{label\}، فمفيش عدد محمّل\.',\{label:at\(RADAR_LISTS\[name\]\.label\)\}\)\}/, 'an unread list says so in the same sentence')
})

test('the queue heading and its empty state separate empty from unread', () => {
  assert.ok(!source.includes('({visibleQueue.length} من {queue.length} محمّل في القسم ده)'), 'no 0 من 0 for an unread queue')
  assert.match(source, /\(القائمة لسه ما اتقرتش، فمفيش عدد\)/, 'the heading names the unread state')
  assert.match(source, /طابور المراجعة ما اتقراش، فالقائمة دي مش فاضية، هي لسه ما اتقرتش\./, 'the empty state stops telling people to extract data from a queue it never read')
})

test('every heading that carried a count from a list says when that list was not read', () => {
  assert.ok(!source.includes('قائمة التغييرات المسجلة ومقارنة قبل/بعد ({staged.length})'), 'no zero count on the changes heading')
  assert.match(source, /\{at\('قائمة التغييرات المسجلة ومقارنة قبل\/بعد'\)\} \{\(\(\)=>\{const st=pageReadState\(pageState\.radarChanges\)/, 'the changes heading asks for its read state')
})

test('the funnel prints its state, and a missing list makes it partial', () => {
  assert.match(source, /funnel=funnelReadState\(\{readState,readErrors,listCount:Object\.keys\(RADAR_LISTS\)\.length\}\)/, 'the funnel reads the states of every list it counts')
  assert.match(source, /funnel==='ready'\?<bdi className="rf-num">\{n\}<\/bdi>:<span className="font-normal">\{funnel==='loading'\?at\('جاري'\):funnel==='unread'\?at\('مش مقروء'\):at\('ناقص'\)\}/, 'a number only when the lists were read, and «مش مقروء» when none was')
  assert.match(source, /الأعداد لسه ما اتقريتش، مش أصفار/, 'before the read the line says the numbers are not counted yet')
  assert.match(source, /at\('مش محسوب: \{labels\}',\{labels:readErrors\.map\(label=>at\(label\)\)\.join\(at\('، '\)\)\}\)/, 'and names which list is missing')
  assert.match(source, /السجلات ما اتقرتش، فالأعداد دي مش أصفار/, 'a funnel with nothing read says so')
})

test('no workflow id or English phrase is left in the copy a person reads', () => {
  for (const latin of ['Detected', 'Needs Verification', 'Approve & Publish', 'Before / After Comparison', 'BRT', '(Before)', '(After)']) {
    assert.ok(!source.includes(latin), `«${latin}» is gone from the copy`)
  }
  assert.match(source, /\(من مرصود لمراجعة\)/, 'the extraction message says the stage in Arabic')
  assert.match(source, /تم حفظ التغيير في مرحلة «مراجعة»/, 'so does the change message')
})

test('an unknown stage is shown as a value, and the mode badge uses the section name', () => {
  assert.match(source, /\|\|<bdi dir="ltr" className="font-mono">\{item\.workflowStage\}<\/bdi>/, 'a stage nobody can translate stays raw, in mono')
  assert.match(source, /\{item\.description \|\| SECTION_LABELS\[item\.mode\] \|\| <bdi dir="ltr" className="font-mono">\{item\.mode\|\|at\('غير مصنّف'\)\}<\/bdi>\}/, 'the badge says the section, not the id')
  assert.match(source, /\{item\.previousInfo \|\| at\('مفيش معلومات سابقة مسجلة'\)\}/, 'a missing before-value says it is missing instead of a dash')
  assert.ok(!source.includes('لا توجد نسخ مؤرشفة بعد —'), 'the snapshot empty state has no dash')
  assert.match(source, /pageReadState\(pageState\.serviceVersions\)==='counted' && <p[^>]*>\{at\('لا توجد نسخ مؤرشفة بعد/, 'and it only claims there are none when the list was read')
  assert.match(source, /\{by:s\.by\|\|at\('مش مسجل'\)/, 'a snapshot with no author says so in Arabic')
})
