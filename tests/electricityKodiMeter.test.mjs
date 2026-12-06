import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {BUILTIN} from '../src/data/services.js'
import {calcKodiMeterBill,calcElectricityBill,KODI_METER_RATE} from '../src/utils/billCalc.js'

const row=BUILTIN.find(r=>r.id==='electricity-tariff')

test('code meter is billed flat at 274 piasters per kWh with no tiers',()=>{
  assert.equal(KODI_METER_RATE,2.74)
  const r=calcKodiMeterBill(100)
  assert.equal(r.flat,true)
  assert.equal(r.rate,2.74)
  assert.equal(r.energyCost,274)
  assert.equal(r.total,274)
  assert.equal(r.customerFee,null)
  assert.equal(calcKodiMeterBill(1200).total,3288)
  assert.equal(calcKodiMeterBill(0).total,0)
  for(const kwh of [1,50,100,201,650,1000,1200]){
    assert.equal(calcKodiMeterBill(kwh).energyCost,Number((kwh*2.74).toFixed(2)),`flat price for ${kwh}`)
  }
})

test('household and prepaid meters stay on the published tiers',()=>{
  assert.equal(calcElectricityBill(50).total,35)
  assert.equal(calcElectricityBill(100).total,75)
  assert.equal(calcElectricityBill(200).total,196)
  assert.equal(calcElectricityBill(650).total,1022.5)
  assert.equal(calcElectricityBill(1200).total,3136)
  assert.notEqual(calcElectricityBill(1200).total,calcKodiMeterBill(1200).total)
})

test('electricity-tariff keeps every household fee line and appends the code meter line',()=>{
  assert.ok(row)
  assert.equal(row.fees.length,16)
  assert.ok(row.fees.slice(0,15).some(f=>f.price.includes('68 قرشًا')))
  assert.ok(row.fees.slice(0,15).some(f=>f.price.includes('258 قرشًا')))
  assert.equal(row.fees.filter(f=>f.label.includes('رسم خدمة العملاء')).length,8)
  const last=row.fees[row.fees.length-1]
  assert.ok(last.label.includes('عداد كودي'))
  assert.ok(last.price.includes('2.74'))
  assert.ok(last.price.includes('274'))
  assert.equal(last.state,'current')
})

test('the electricity note carries no published rate and the fees slot carries the flat price',()=>{
  // One place for a number: the note states no price at all, and the fees slot states the flat one.
  for(const rate of ['68','78','95','155','195','210','258','274','2.74'])assert.ok(!row.note.includes(rate),'the note repeats the published figure '+rate)
  const html=readFileSync(new URL('../public/services/electricity-tariff/index.html',import.meta.url),'utf8')
  const start=html.indexOf('<h2>الرسوم</h2>'),slot=html.slice(start,html.indexOf('</ul>',start))
  assert.ok(start>-1&&slot.length,'the fees slot is missing from the generated page')
  assert.ok(slot.includes('عداد كودي'),'the fees slot lost the code-meter row')
  assert.ok(slot.includes('2.74'),'the fees slot lost the flat price in pounds')
  assert.ok(slot.includes('274'),'the fees slot lost the flat price in piasters')
  assert.ok(row.note.includes('شهادة موافقة على توصيل المرافق'))
  assert.ok(row.note.includes('6 سبتمبر 2026'))
  assert.ok(row.note.includes('بدون شرائح')||row.note.includes('من غير شرائح'))
  assert.ok(row.checkedFields.includes('kodi-meter-tariff'))
  assert.ok(row.unresolvedFields.includes('november-2026-kodi-reduction'))
  assert.ok(row.unresolvedFields.includes('august-2026-increase'))
  assert.equal(row.checkedAt,'2026-12-05')
  assert.ok(row.extraSources.includes('https://egyptera.org/ar/TarrifApril2026.aspx'))
  assert.ok(row.extraSources.includes('https://egyptera.org/ar/FAQ.aspx'))
})

test('calculator offers household and code meter as separate choices',()=>{
  const src=readFileSync('src/components/BillCalculator.jsx','utf8')
  assert.ok(src.includes("['regular','منزلي عادي']"))
  assert.ok(src.includes("['kodi','عداد كودي']"))
  assert.equal(src.includes('منزلي عادي / كودي'),false)
  assert.ok(src.includes('calcKodiMeterBill(kwh,kodiRate)'))
  assert.ok(src.includes('شهادة موافقة على توصيل المرافق'))
  assert.ok(src.includes('tariffsSources'))
})
