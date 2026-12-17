import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// The two route-move notices are the only place an admin learns that a fare or a timetable stops being verified when
// from/to moves, so where they sit is part of the guarantee. The editor's fieldset is written as one long JSX line in
// this component, so the test reads the source the way the other admin tests do rather than mounting the page.
const src=readFileSync(new URL('../src/admin/AdminTransitRecords.jsx',import.meta.url),'utf8')
const at=s=>src.indexOf(s)

test('each route-move notice sits on the intercity fieldset, once, before the review button',()=>{
  for(const id of ['intercity-fare-pair-notice','intercity-schedule-pair-notice']){
    assert.equal((src.match(new RegExp(`data-testid="${id}"`,'g'))||[]).length,1,`${id} appears once`)
    assert.ok(at(`data-testid="${id}"`)>-1,`${id} is on the form`)
    assert.ok(at(`data-testid="${id}"`)<at(">{at('مراجعة تعديل السجل')}<"),`${id} comes before the review button`)
  }
})

test('each notice renders only for an intercity row, from its own computed line',()=>{
  assert.equal(src.includes("const farePairNotice=!isHub&&editing?.data&&form?intercityFarePairNotice(form,editing.data,lang):''"),true,'a hub row gets no intercity fare notice')
  assert.equal(src.includes("const schedulePairNotice=!isHub&&editing?.data&&form?intercitySchedulePairNotice(form,editing.data,lang):''"),true,'a hub row gets no intercity timetable notice')
  assert.ok(at('{farePairNotice&&')<at('data-testid="intercity-fare-pair-notice"'),'the fare notice is rendered from its computed line')
  assert.ok(at('{schedulePairNotice&&')<at('data-testid="intercity-schedule-pair-notice"'),'the timetable notice is rendered from its computed line')
})

test('the confirm step says what the user will see after a route move',()=>{
  assert.ok(at('review?.after?.contentEdit?.farePairMoved')>-1,'the fare line is on the confirm step')
  assert.ok(at('review?.after?.contentEdit?.schedulePairMoved')>-1,'the timetable line is on the confirm step')
})
