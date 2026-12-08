import test from 'node:test'
import assert from 'node:assert/strict'
import {ADHKAR} from '../src/data/worship.js'

// Item 73, content review of the adhkar tab. The tab told the reader to say the same dhikr twice inside one
// set: «أذكار بعد الصلاة» carried the tahlil twice, once under «متفق عليه» and once under «رواه مسلم» with
// «(تمام المائة)» on the end. One dhikr, one row.
const byCat={}
for(const item of ADHKAR) (byCat[item.cat] ||= []).push(item)

test('no set carries the same dhikr twice',()=>{
  for(const [cat,items] of Object.entries(byCat)){
    const seen=new Map()
    for(const item of items){
      const key=item.text.trim()
      assert.ok(!seen.has(key),`${cat}: «${item.id}» repeats «${seen.get(key)}»`)
      seen.set(key,item.id)
    }
  }
})

test('the after-prayer tahlil is one row, and it still says it completes the hundred',()=>{
  const tahlil=byCat['أذكار بعد الصلاة'].filter(i=>i.text.includes('لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ'))
  assert.equal(tahlil.length,1)
  assert.match(tahlil[0].text,/تمام المائة/)
})

// The istikhara du'a sat in two sets: «أذكار اليوم والليلة» and «الاستخارة وأدعية الحاجة». The reader met it
// twice, and only one of the two told them how to make the prayer. It stays where they go looking for it.
test('the istikhara du\'a is in one set, and it is the one that explains how',()=>{
  const hits=ADHKAR.filter(i=>i.text.includes('أَسْتَخِيرُكَ بِعِلْمِكَ'))
  assert.equal(hits.length,1)
  assert.equal(hits[0].cat,'الاستخارة وأدعية الحاجة والفرج')
  assert.match(hits[0].ref,/ركعتين/)
})

// «الحمد لله الذي أطعمني» was in «أذكار اليوم والليلة» and again in «أذكار السفر والمنزل والطعام», the second
// with the fuller isnad (أبو داود والترمذي against أبو داود). The set that names الطعام keeps it.
test('the du\'a after eating is in one set, with the fuller citation',()=>{
  const hits=ADHKAR.filter(i=>i.text.includes('الَّذِي أَطْعَمَنِي هَذَا'))
  assert.equal(hits.length,1)
  assert.equal(hits[0].cat,'أذكار السفر والمنزل والطعام')
  assert.match(hits[0].ref,/الترمذي/)
})

// The sleep set had one row whose count said 33 and whose text held three adhkar — «سبحان الله (33)، والحمد
// لله (33)، والله أكبر (34)» — so the counter and the text disagreed by 67 taps. The row is what its own text
// said: three rows, and their counts add to the hundred.
test('the tasbih before sleep counts what its text says',()=>{
  const sleep=ADHKAR.filter(i=>i.cat==='أذكار النوم والاستيقاظ')
  const three=['s_tasbih','s_hamd','s_takbir'].map(id=>sleep.find(i=>i.id===id))
  assert.ok(three.every(Boolean),'the three adhkar are three rows')
  assert.deepEqual(three.map(i=>i.count),[33,33,34])
  assert.equal(three.reduce((sum,i)=>sum+i.count,0),100)
  for(const item of sleep) assert.ok(!/\((33|34)\)/.test(item.text),`${item.id} still packs several counts into one text`)
})
