import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {PLACE_AMBIGUITY} from '../src/data/placeAmbiguity.js'
import {ambiguityFor,foldPlaceName,PLACE_AMBIGUITY_COUNTS,PLACE_KIND_LABELS} from '../src/utils/placeAmbiguity.js'

const raw=fs.readFileSync(new URL('../src/data/placeAmbiguity.js',import.meta.url),'utf8')
const entries=PLACE_AMBIGUITY.entries

test('خريطة الغموض: الشكل والعدد',()=>{
  assert.equal(PLACE_AMBIGUITY_COUNTS.many,entries.length)
  assert.ok(entries.length>=150,`عدد الأسماء الغامضة ${entries.length}`)
  assert.equal(PLACE_AMBIGUITY_COUNTS.names,2155)
  for(const entry of entries){
    assert.ok(entry.nodes.length>=2,`${entry.name} مش غامض`)
    assert.ok(entry.variants.length>=1)
    assert.equal(Object.values(entry.kinds).reduce((a,b)=>a+b,0),entry.nodes.length)
  }
})

test('كل عقدة في الخريطة مربوطة بصف موجود في بيانات التطبيق',()=>{
  const allowed=/^(METRO_STATIONS|BRT_ROUTE\.stations|LRT_AND_MONORAIL\[|MICROBUS_HUBS:|GIZA_YARDS:|PUBLIC_BUSES:|TRAIN_STATIONS:|TRANSFER_TIPS:)/
  for(const entry of entries){
    const folded=foldPlaceName(entry.name)
    for(const node of entry.nodes){
      assert.ok(node.kind&&node.id&&node.name&&node.row,`عقدة ناقصة في ${entry.name}`)
      assert.match(node.row,allowed,`صف غير معروف في ${entry.name}: ${node.row}`)
      assert.equal(foldPlaceName(node.name),folded,`عقدة باسم مختلف في ${entry.name}`)
      assert.ok(PLACE_KIND_LABELS[node.kind],`نوع عقدة من غير تسمية: ${node.kind}`)
    }
  }
})

test('«حلوان» بترجع أكتر من نوع واحد ومحدش بيختار بدل المستخدم',()=>{
  const hit=ambiguityFor('حلوان')
  assert.ok(hit)
  assert.ok(hit.nodes.length>=2)
  assert.ok(hit.kinds.includes('metro'))
  assert.equal(hit.kinds.length,new Set(hit.nodes.map(n=>n.kind)).size)
})

test('التطبيع بيوصل لنفس الاسم مع موقف/محطة وقوس',()=>{
  assert.equal(foldPlaceName('موقف حلوان'),foldPlaceName('حلوان'))
  assert.equal(foldPlaceName('محطة حلوان (القاهرة)'),foldPlaceName('حلوان'))
  assert.equal(foldPlaceName('٦ أكتوبر'),foldPlaceName('6 اكتوبر'))
})

test('مفيش إحداثيات في ملف الخريطة',()=>{
  assert.doesNotMatch(raw,/\blat\s*:/)
  assert.doesNotMatch(raw,/\blng\s*:/)
  assert.doesNotMatch(raw,/\blatitude\b/)
})
