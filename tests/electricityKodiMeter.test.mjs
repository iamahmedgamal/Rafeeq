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
  // The April 2026 table publishes the month its tariff took effect, so the row is current and dated by that. It is
  // not dated by an update stamp: the page carries none, and a row that claimed one would invent it.
  assert.equal(last.state,'current','the tariff page publishes an effective date, so the code-meter row is current')
  assert.equal(last.sourceDate,'2026-04-01','the code-meter row lost the day the tariff took effect')
  assert.equal(last.sourceDateKind,'effective','the code-meter row is dated by the tariff taking effect, not by a page update')
  // Every household tier and every customer-service line must still be there, not merely the two spot-checked above.
  // Inverted with the band labels: the page labels the bracket and the band separately, so each consumption row now
  // carries both, and the bare band wording that read the bracket as the band must stay gone.
  for(const band of ['الشريحة من 0 إلى 200','الشريحة من 201 إلى 350','الشريحة من 351 إلى 650','الشريحة من صفر إلى 1000','الشريحة من صفر إلى أكثر من 1000'])assert.ok(row.fees.some(f=>f.label.includes(band)),'the band is missing from the fee table: '+band)
  const consumption=row.fees.filter(f=>!f.label.includes('رسم خدمة العملاء')&&!f.label.includes('عداد كودي'))
  for(const gone of ['استهلاك من 101 إلى 200 ك.و.س','استهلاك من 201 إلى 350 ك.و.س','استهلاك من 351 إلى 650 ك.و.س','استهلاك أكثر من 650 وحتى 1000 ك.و.س'])assert.ok(!consumption.some(f=>f.label.includes(gone)),'the old bare-band wording came back: '+gone)
  const ninetyFive=row.fees.find(f=>f.price.includes('95 قرشًا'))
  assert.ok(ninetyFive.price.includes('للجزء من صفر إلى 200'),'the 95-piastre row prices the part from zero to 200, not the whole band')
  assert.ok(!ninetyFive.price.includes('على كامل الاستهلاك'),'«على كامل الاستهلاك» is false above 200 kWh and must not come back')
  for(const tier of ['0 إلى 50','51 إلى 100','101 إلى 200','201 إلى 350','351 إلى 650','651 إلى 1000','أكثر من 1000'])assert.ok(row.fees.some(f=>f.label.includes(tier)),'the tier is missing from the fee table: '+tier)
  assert.equal(row.fees.filter(f=>f.label.includes('رسم خدمة العملاء')).length,8,'the customer-service ladder lost a band')
})

test('the electricity note carries all sixteen rates as a ladder and still says the app computes no bill',()=>{
  // Inverted with the ladder: the note now carries the published rates in the page's own block wording, because
  // the tariff list hides any row that does not open with a pound amount. The guard protects the ladder and the limit.
  const ladder=row.note.split('\n').filter(l=>l.trim().startsWith('•'))
  assert.ok(ladder.length>=11,'the note lost its rate ladder: '+ladder.length+' bullet lines')
  for(const ar of ['٦٨','٧٨','٩٥','١٥٥','١٩٥','٢١٠','٢٥٨','٢٧٤'])assert.ok(row.note.includes(ar),'the ladder lost the published rate '+ar)
  // the block structure is what a band label would destroy: a rate on a slice, not on the whole band
  assert.ok(/أول 200 ك\.و\.س/.test(row.note),'the ladder lost the wording that 95 piastres applies to the first 200, not the whole band')
  assert.ok(/من صفر إلى 1000/.test(row.note),'the ladder lost the above-650 block wording')
  assert.ok(/مش بيحسب فاتورة ولا إجمالي/.test(row.note),'the note no longer says the app computes no bill and no total')
  assert.ok(/اشتراك شهري ثابت مش رسم خدمة/.test(row.note),'the note no longer says the customer-service charge is a subscription, not a fee')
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
  // The Arabic tariff path returns 404 today; it stays out of the sources and the note records why.
  assert.ok(!row.extraSources.includes('https://egyptera.org/ar/TarrifApril2026.aspx'),'the removed arabic path is back in the sources')
  assert.ok(/404/.test(row.note),'the note does not record that the arabic path returns 404')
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
