import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// Item 68 (16:46): «رغي كتير». Opening «بيتك» put three blocks of plan text above the family itself: what the free
// plan allows, the transition deadline, and a Pro limit notice. The one warning that must not be missed - this
// device is not saving - stays at the top; the plan talk sits under the family now.
const src=readFileSync(new URL('../src/components/Family.jsx',import.meta.url),'utf8')
const at=s=>src.indexOf(s)
const switcher=at('{/* Family Switcher */}')

test('the family comes before the plan',()=>{
  assert.ok(switcher>0)
  for(const plan of ['children.length>policy.freeChildren','paidDeadline>0','notice&&limitHit&&<ProLimitCard']){
    assert.ok(at(plan)>switcher,plan+' sits under the family')
  }
})

test('the warning about losing records stays at the top',()=>{
  const warn=at('{storeWarn&&')
  assert.ok(warn>0&&warn<switcher,'the not-saving warning is above the family')
  assert.match(src.slice(warn,warn+900),/صدّر بيانات الأسرة دلوقتي/,'and keeps its way out')
})

test('nothing was dropped, only moved',()=>{
  for(const keep of ['اختار ','التذكيرات الإضافية هتتوقف','ProLimitCard text={notice}']) assert.ok(src.includes(keep),keep)
})
