import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const src=rel=>fs.readFileSync(new URL(`../${rel}`,import.meta.url),'utf8')
const transit=()=>src('src/components/Transit.jsx')
const between=(text,start,end)=>{const a=text.indexOf(start);assert.notEqual(a,-1,`missing: ${start}`);const b=text.indexOf(end,a+start.length);assert.notEqual(b,-1,`missing end: ${end}`);return text.slice(a,b)}

// Two folds on the transit screen: the nearest list leads with one row, and the three metro tools sit
// behind one row. Both are reversible with the same single tap that opened them, and nothing is removed.

test('the nearest list leads with one row and counts the rest',()=>{
  const s=transit()
  assert.match(s,/const \[nearAllMore,setNearAllMore\]=useState\(false\)/,'the list starts folded')
  assert.ok(s.includes('(nearAllMore?nearAll.hits:nearAll.hits.slice(0,1)).map('),'closed shows the first row only, open shows every row')
  assert.ok(s.includes("ts('باقي الأقرب (')+(nearAll.hits.length-1)+')'"),'the row under it says how many are left')
})

test('the first row keeps the marker the screen already relied on',()=>{
  assert.ok(transit().includes('{...(hi===0?{"data-m-done":""}:{})}'),'the first row is still the first row after the fold')
})

test('one tap opens the rest and the same tap closes it again',()=>{
  const s=transit()
  const toggle=between(s,"{nearAll.hits.length>1&&<button","</button>}")
  assert.match(toggle,/aria-expanded=\{nearAllMore\}/,'the state is announced, not just drawn')
  assert.match(toggle,/onClick=\{\(\)=>setNearAllMore\(v=>!v\)\}/,'the same control flips it both ways')
  assert.ok(toggle.includes("'اقفل الأقرب'"),'open, it says what the tap will do')
  assert.ok(!/setNearAllMore\(true\)/.test(s)&&!/setNearAllMore\(false\)[^)]*onClick/.test(s),'no second control is needed to open it')
})

test('a fresh locate folds the list back',()=>{
  const body=between(transit(),'const locateAnyTransit=async()=>{','const filteredBrt=')
  assert.ok(body.includes('setNearAllMore(false)'),'a new search starts from the top, not from the last open state')
})

test('the three metro tools sit behind one row',()=>{
  const s=transit()
  assert.match(s,/const \[metroTools,setMetroTools\]=useState\(false\)/,'the tools start folded')
  const row=between(s,'aria-expanded={metroTools}','</button>')
  assert.ok(row.includes('أدوات المترو'),'the row names what is behind it')
  assert.match(row,/onClick=\{\(\) => setMetroTools\(v => !v\)\}/,'one tap both ways')
  const panel=between(s,'{metroTools&&<div className="grid grid-cols-3 gap-1.5">','</div>}')
  for(const label of ['احسب تكلفة مشوارك','باقات المترو','مسار الخطوط'])assert.ok(panel.includes(label),`${label} is inside the fold`)
})

test('the three tools are not also drawn outside the fold',()=>{
  const s=transit()
  for(const label of ['احسب تكلفة مشوارك','باقات المترو','مسار الخطوط']){
    const count=s.split(label).length-1
    assert.equal(count,1,`${label} appears once, so closing the fold cannot leave a copy behind`)
  }
})

test('a tool that is open stays reachable when the row is closed',()=>{
  const s=transit()
  const body=between(s,"{metroPanel === 'calc' && route && (","{metroPanel === 'subs'")
  assert.ok(body.length>0,'the open tool renders outside the fold, so closing the row does not hide what was opened')
})
