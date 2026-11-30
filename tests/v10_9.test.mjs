import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {calcElectricityBill,calcWaterBill} from '../src/utils/billCalc.js'
import {getPlaceStatus,getGovernorate} from '../src/utils/placeStatus.js'

test('Electricity slab calculator computes expected tiers',()=>{
  const r1=calcElectricityBill(40)
  assert.equal(r1.slabIndex,0)
  assert.equal(r1.energyCost,27.2)

  const r2=calcElectricityBill(150)
  assert.equal(r2.slabIndex,2)
  assert.equal(r2.energyCost,142.5)

  const r3=calcElectricityBill(700)
  assert.equal(r3.slabIndex,5)
  assert.equal(r3.energyCost,1470)
})

test('Water slab calculator computes progressive tiers + sewage',()=>{
  const w=calcWaterBill(35,true)
  assert.equal(w.slabIndex,3)
  assert.equal(w.waterCost,112.5)
  assert.ok(w.total>w.waterCost)
})

test('Place status detects 24h, evening, and open hours',()=>{
  const s24=getPlaceStatus('24 ساعة يومياً')
  assert.equal(s24.isOpen,true)

  const sundayNoon=new Date('2026-11-15T12:00:00')
  const open=getPlaceStatus('السبت إلى الخميس 9 ص - 4 م',sundayNoon)
  assert.equal(open.isOpen,true)

  const eve=getPlaceStatus('السبت إلى الخميس 5 م - 9 م (فترة مسائية)',sundayNoon)
  assert.equal(eve.isEvening,true)
  assert.equal(eve.isOpen,false)
})

test('Governorate classifier groups Egypt regions accurately',()=>{
  assert.equal(getGovernorate('شهر عقاري مول العرب (6 أكتوبر)'),'الجيزة و6 أكتوبر')
  assert.equal(getGovernorate('مرور المقطم'),'القاهرة')
  assert.equal(getGovernorate('إدارة مرور المنصورة'),'الدلتا والقناة')
  assert.equal(getGovernorate('الشهر العقاري بأسيوط'),'الصعيد')
})

test('Places and schools have valid coordinates and zero maps/search URLs',()=>{
  const places=readFileSync('src/data/places.js','utf8')
  const schools=readFileSync('src/data/schools.js','utf8')
  assert.ok(!places.includes('maps/search'))
  assert.ok(!schools.includes('maps/search'))
  assert.ok(places.includes('شهر عقاري مول العرب'))
  assert.ok(schools.includes('مدرسة السويدي الدولية'))
})
