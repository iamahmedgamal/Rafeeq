import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {solveMetroRoute,METRO_LINES,lrtOrMonorailFare,METRO_FARE_SOURCE,PRM_ACCESSIBILITY,LRT_AND_MONORAIL,STATION_PLACE_LABELS} from '../src/data/transit.js'

const source=fs.readFileSync(new URL('../src/data/transit.js',import.meta.url),'utf8')
const line1=METRO_LINES.line1.stations
const metroFare=(a,b)=>solveMetroRoute(line1[a],line1[b]).fare

test('شرائح المترو مطابقة للشرائح الأربعة المنشورة عند كل حد',()=>{
  assert.equal(metroFare(0,8),10)   // 9 محطات
  assert.equal(metroFare(0,9),12)   // 10 محطات
  assert.equal(metroFare(0,15),12)  // 16 محطة
  assert.equal(metroFare(0,16),15)  // 17 محطة
  assert.equal(metroFare(0,22),15)  // 23 محطة
  assert.equal(metroFare(0,23),20)  // 24 محطة
  assert.equal(metroFare(0,34),20)  // الخط كامل
})

test('شرائح القطار الكهربائي الخفيف مطابقة لشرائح المشغّل',()=>{
  assert.equal(lrtOrMonorailFare('lrt',1),10)
  assert.equal(lrtOrMonorailFare('lrt',3),10)
  assert.equal(lrtOrMonorailFare('lrt',4),15)
  assert.equal(lrtOrMonorailFare('lrt',7),15)
  assert.equal(lrtOrMonorailFare('lrt',8),20)
  assert.equal(lrtOrMonorailFare('lrt',20),20)
})

test('مصدر تعريفة المترو صفحة رسمية بتنشر الشرائح الأربعة بتاريخ تحديث',()=>{
  // الصفحة دي على بوابة محافظة القاهرة، وبتنشر شرائح المترو كلها مش شرائح خط واحد،
  // فبقت هي المصدر بدل صفحة مشغّل الخط الثالث اللي كانت محدودة بخط واحد.
  assert.match(METRO_FARE_SOURCE.url,/^https:\/\/www\.cairo\.gov\.eg\/ar\/governorate-services\/transportation-services\/metro\/metro-tickets\/$/)
  assert.equal(METRO_FARE_SOURCE.checkedAt,'2026-12-10')
  assert.equal(METRO_FARE_SOURCE.sourceStamp,'يونيو 2026')
  assert.deepEqual(METRO_FARE_SOURCE.tiers.map(t=>[t.stations,t.price]),[[9,10],[16,12],[23,15],[39,20]])
  assert.match(METRO_FARE_SOURCE.note,/يونيو 2026/)
  assert.match(source,/cairo\.gov\.eg\/ar\/governorate-services\/transportation-services\/metro\/metro-tickets/)
})

test('علامات إتاحة الوصول تغطي محطات المشغّل بالظبط',()=>{
  const gl3=[...new Set([...METRO_LINES.line3.stations,...(METRO_LINES.line3.branch||[])])]
  assert.equal(gl3.length,34,`محطات الخط الثالث المتكررة: ${[...METRO_LINES.line3.stations,...(METRO_LINES.line3.branch||[])].length}`)
  assert.equal(PRM_ACCESSIBILITY.gl3.published,34)
  assert.equal(PRM_ACCESSIBILITY.gl3.stations.length,34)
  for(const station of PRM_ACCESSIBILITY.gl3.stations){
    assert.ok(gl3.includes(station.name),`محطة مش في بيانات الخط الثالث: ${station.name}`)
    assert.ok(station.operatorLabel,`محطة من غير اسم المشغّل: ${station.name}`)
  }
  const lrt=LRT_AND_MONORAIL.find(net=>net.id==='lrt').stations.map(s=>s.name)
  assert.equal(PRM_ACCESSIBILITY.lrt.stations.length,12)
  for(const station of PRM_ACCESSIBILITY.lrt.stations){
    assert.ok(lrt.includes(station.name),`محطة مش في بيانات القطار الخفيف: ${station.name}`)
  }
  assert.equal(PRM_ACCESSIBILITY.gl3.accessible,PRM_ACCESSIBILITY.gl3.published)
  assert.equal(PRM_ACCESSIBILITY.lrt.accessible,PRM_ACCESSIBILITY.lrt.published)
  assert.equal(PRM_ACCESSIBILITY.gl3.everyStationMarked,true)
})

test('المحطتين اللي في التطبيق ومش على خريطة المشغّل مذكورتين بالاسم',()=>{
  const lrt=LRT_AND_MONORAIL.find(net=>net.id==='lrt').stations.map(s=>s.name)
  const published=PRM_ACCESSIBILITY.lrt.stations.map(s=>s.name)
  const missing=lrt.filter(name=>!published.includes(name))
  assert.deepEqual(missing,['كاتدرائية الميلاد','القيادة الاستراتيجية'])
  assert.match(source,/12 محطة للقطار الخفيف/)
})

test('تسميات المدن من خريطة المشغّل: 46 محطة بالظبط، ولا تسمية لمحطة مش على الخريطة',()=>{
  const gl3=new Set([...METRO_LINES.line3.stations,...(METRO_LINES.line3.branch||[])])
  const lrt=LRT_AND_MONORAIL.find(net=>net.id==='lrt').stations.map(s=>s.name)
  assert.equal(STATION_PLACE_LABELS.gl3.stations.length,34)
  assert.equal(STATION_PLACE_LABELS.lrt.stations.length,12)
  assert.equal(STATION_PLACE_LABELS.gl3.stations.length+STATION_PLACE_LABELS.lrt.stations.length,46)
  for(const row of STATION_PLACE_LABELS.gl3.stations){
    assert.ok(gl3.has(row.station),`تسمية لمحطة مش في الخط الثالث: ${row.station}`)
    assert.ok(row.label.trim().length>0)
  }
  for(const row of STATION_PLACE_LABELS.lrt.stations){
    assert.ok(lrt.includes(row.station),`تسمية لمحطة مش في القطار الخفيف: ${row.station}`)
    assert.ok(row.label.trim().length>0)
  }
  // التسمية مربوطة بالخريطة اللي جاية منها ومقروءة في تاريخ
  for(const net of ['gl3','lrt']){
    assert.match(STATION_PLACE_LABELS[net].source,/mobilitycairo\.com/)
    assert.match(STATION_PLACE_LABELS[net].checkedAt,/^\d{4}-\d{2}-\d{2}$/)
  }
  // مفيش تسمية لمحطة مش على خريطة المشغّل (المحطتين الجداد لسه بره التغطية)
  const covered=new Set([...STATION_PLACE_LABELS.lrt.stations.map(r=>r.station)])
  assert.ok(!covered.has('كاتدرائية الميلاد'))
  assert.ok(!covered.has('القيادة الاستراتيجية'))
})

test('المحطتين اللي المشغّل لسه مش ساجلهم مذكور عندهم إن الخريطة أقدم من الافتتاح',()=>{
  const lrt=LRT_AND_MONORAIL.find(net=>net.id==='lrt').stations
  for(const name of ['كاتدرائية الميلاد','القيادة الاستراتيجية']){
    const st=lrt.find(s=>s.name===name)
    assert.ok(st,`محطة ناقصة: ${name}`)
    assert.match(st.note,/خريطة الخط على موقع المشغّل/)
    assert.match(st.note,/أقدم من تاريخ الافتتاح/)
    assert.match(st.note,/تقرير الوزارة|تقارير وزارة النقل/)
  }
})
