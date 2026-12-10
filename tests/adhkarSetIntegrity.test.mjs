import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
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
  assert.equal(tahlil[0].note,'تمام المائة')
  assert.ok(!/تمام المائة/.test(tahlil[0].text),'the note is not inside the words')
})

// The istikhara du'a sat in two sets: «أذكار اليوم والليلة» and «الاستخارة وأدعية الحاجة». The reader met it
// twice, and only one of the two told them how to make the prayer. It stays where they go looking for it.
test('the istikhara du\'a is in one set, and it is the one that explains how',()=>{
  const hits=ADHKAR.filter(i=>i.text.includes('أَسْتَخِيرُكَ بِعِلْمِكَ'))
  assert.equal(hits.length,1)
  assert.equal(hits[0].cat,'الاستخارة وأدعية الحاجة والفرج')
  assert.match(hits[0].note,/ركعتا/,'the how-to is an instruction, not part of the citation')
})

// «الحمد لله الذي أطعمني» was in «أذكار اليوم والليلة» and again in «أذكار السفر والمنزل والطعام», the second
// with the fuller citation. The set that names الطعام keeps it. The citation is Ibn Majah 3285 (hasan): the
// Abu Dawud 3850 and Tirmidhi 3457 routes the row used to name are both weak.
test('the du\'a after eating is in one set, with the fuller citation',()=>{
  const hits=ADHKAR.filter(i=>i.text.includes('الَّذِي أَطْعَمَنِي هَذَا'))
  assert.equal(hits.length,1)
  assert.equal(hits[0].cat,'أذكار السفر والمنزل والطعام')
  assert.match(hits[0].ref,/ابن ماجه/)
  assert.match(hits[0].ref,/3285/)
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

// A how-to sentence sitting in `ref` reads as a citation that is not a citation: «رقية موضع الألم — رواه مسلم
// (تضع يدك على الذي تألّم…)». The source stays in ref; the instruction moves to its own line.
test('no citation line carries an instruction',()=>{
  for(const item of ADHKAR) assert.ok(!/[()]/.test(item.ref.replace(/\([^)]*\d{3,4}\)|\(\d+\)/g,'')),`${item.id}: ${item.ref}`)
  const pain=ADHKAR.find(i=>i.id==='r_pain')
  assert.ok(pain.note&&pain.note.includes('تضع يدك'),'the instruction survives, on its own line')
  assert.equal(pain.ref,'رقية موضع الألم من الجسد — رواه مسلم')
})

// The same rule as the completion note: a parenthetical that is instruction, not recitation, comes out of the
// words. ist_main was the worst — «أَنَّ هَذَا الْأَمْرَ (ويُسمّي حاجته) خَيْرٌ لِي» put an instruction in the
// middle of the du'a sentence. tr_ride is deliberately not in this list: its (3) markers are a sourcing question,
// not a wording one, and it waits for that answer rather than being tidied to suit the counter.
test('no recited text carries an instruction inside it',()=>{
  const fixed=['ist_main','p_istighfar','tr_dress','tr_food_before','p_tahlil']
  for(const id of fixed){
    const item=ADHKAR.find(i=>i.id===id)
    assert.ok(item,id+' still exists')
    assert.ok(!/[()]/.test(item.text),`${id} still carries a parenthetical inside the words: ${item.text.slice(0,60)}`)
  }
  const food=ADHKAR.find(i=>i.id==='tr_food_before')
  assert.match(food.note,/فإن نسي/,'the instruction survives on the note')
  const isti=ADHKAR.find(i=>i.id==='ist_main')
  assert.match(isti.note,/يُسمّى الأمر/,'naming the need is still told to the reader, on the note')
})

// A count belongs in the count field and an ayah reference belongs in the ref line. Where the same text did both
// jobs, the reader could not tell which part of the line was the dhikr.
test('counts and ayah references are not written into the words',()=>{
  for(const id of ['m_muawwidhat','e_muawwidhat','p_muawwidhat','s_kursi','s_baqarah']){
    const item=ADHKAR.find(i=>i.id===id)
    assert.ok(item,id+' still exists')
    assert.ok(!/[()]/.test(item.text),`${id} still writes a reference or a count into its text`)
  }
  assert.match(ADHKAR.find(i=>i.id==='s_kursi').ref,/البقرة: 255/,'the ayah is cited where citations live')
  assert.match(ADHKAR.find(i=>i.id==='s_baqarah').ref,/البقرة: 285-286/)
  assert.match(ADHKAR.find(i=>i.id==='p_muawwidhat').note,/بعد الفجر والمغرب/,'the three-times rule survives on the note')
})

// tr_ride cited «رواه مسلم» while carrying words from a different narration: Muslim 1342 (Ibn Umar) has the takbir
// three times, then the verse, and the three-fold الحمد لله and the closing «سبحانك اللهم إني ظلمت نفسي» are not in
// it. Abu Dawud 2602 (Ali, graded sahih by al-Albani) is the narration that carries them in that order. Each row
// now sits under the source that carries it, and no row is blended.
test('the riding du\'a is one narration per row, each under its own source',()=>{
  const ride=ADHKAR.find(i=>i.id==='tr_ride')
  const ibnUmar=ADHKAR.find(i=>i.id==='tr_ride_ibn_umar')
  assert.ok(ride&&ibnUmar,'both narrations are present')
  assert.match(ride.ref,/أبو داود \(2602\)/,'the row with the three-folds cites Abu Dawud')
  assert.match(ride.text,/سُبْحَانَكَ اللَّهُمَّ/,'and carries its closing')
  assert.match(ibnUmar.ref,/مسلم \(1342\)/,'the other row cites Muslim')
  assert.ok(!/سُبْحَانَكَ اللَّهُمَّ/.test(ibnUmar.text),'and does not carry words from the other narration')
  for(const item of [ride,ibnUmar]) assert.ok(!/[()0-9]/.test(item.text),'no parenthetical or digit is left inside the words')
})

// Rendered at 360: the note read as its own line everywhere except under the istikhara du'a, where it wrapped to two
// lines right under a long text and the eye had to stop to separate them. One step of top margin, nothing else.
test('the note sits under the dhikr with a margin of its own',()=>{
  const src=readFileSync(new URL('../src/components/Worship.jsx',import.meta.url),'utf8')
  const line=src.split('\n').find(l=>l.includes('{item.note&&'))
  assert.ok(line,'the note line is still rendered')
  assert.ok(!/-mt-/.test(line),'the note is not pulled up into the text any more')
  assert.match(line,/mt-0\.5 mb-3/,'it carries its own top margin')
})
