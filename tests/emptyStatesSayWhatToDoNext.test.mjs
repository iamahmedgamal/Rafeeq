import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// Ahmed's note from Aslak's build: his empty states tell the person what to do next, ours mostly say the thing is
// empty. A state that only reports absence leaves someone staring at a screen with no next move.
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')

test('the family readings state names the next move, not just the absence',()=>{
  const src=read('src/components/Family.jsx')
  assert.ok(!src.includes('لا توجد قراءات حرارة أو جرعات مسجلة بعد لهذا الفرد.'),'the bare absence line is gone')
  const line=src.split('\n').find(l=>l.includes('لسه مفيش قراءات حرارة'))
  assert.ok(line,'the empty state still exists')
  assert.match(line,/سجّل أول قراءة/,'it tells the reader what to do')
  assert.match(line,/هتلاقيها هنا بالتاريخ/,'and where the result will appear')
})

test('the transport-prices state points at the day select that is already on the screen',()=>{
  const src=read('src/components/TransportPrices.jsx')
  assert.ok(!src.includes('مفيش رحلات مقروءة للخط ده يوم العينة'),'the warning-only line is gone')
  const line=src.split('\n').find(l=>l.includes('مفيش له رحلات مقروءة يوم'))
  assert.ok(line,'the empty state still exists')
  assert.match(line,/arDate\(dates\.travelDate\)/,'it names the day the reader is looking at')
  assert.match(line,/يوم السفر/,'and points at the select that changes it')
})

test('the shared default no longer reads like a database message',()=>{
  const src=read('src/components/ui/StateViews.jsx')
  assert.ok(!src.includes("title = 'لا توجد بيانات حالياً'"),'the dead default is gone')
  assert.match(src,/title = 'لسه مفيش حاجة هنا\.'/)
})

test('every EmptyState caller passes a description that says what to do',()=>{
  const glob=read('src/components/CommunityTransit.jsx')
  const calls=glob.split('<EmptyState').slice(1)
  assert.ok(calls.length>0,'there is at least one caller')
  for(const call of calls){
    const block=call.slice(0,600)
    assert.match(block,/description=/,'a caller renders an EmptyState with no description')
  }
})
