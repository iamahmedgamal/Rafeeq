import test from 'node:test'
import assert from 'node:assert/strict'
import {mergeServiceCatalog,refusedFeeReplacements,feesRefusalMessage} from '../src/utils/serviceCatalog.js'
import {BUILTIN as REAL_CATALOG} from '../src/data/services.js'

// The incident these pin: a batch wrote one verdict row («مفيش تعريفة منشورة») over services that already carried
// priced rows, and the shallow spread in mergeServiceCatalog let the one-row array replace the eight. The prices were
// still in the repo and were invisible on screen. A verdict row has no price, and a shorter priced array has fewer
// facts, so both are refused unless the document carries feesReplaced:true - a person's decision taken in the editor.
const priced=(label,price,state='current')=>({label,price,state,sourceUrl:'https://www.incometax.gov.eg/brackets',readAt:'2026-11-30'})
const verdict=(text='مفيش تعريفة منشورة')=>({label:'الرسم',state:'not_published',verdictText:text,sourceUrl:'https://digital.gov.eg/categories/terms/x',readAt:'2026-12-06',sourceReachable:true,official:true})
const EIGHT=[priced('شريحة أولى','10%'),priced('شريحة تانية','15%'),priced('شريحة تالتة','20%'),priced('شريحة رابعة','22.5%'),priced('شريحة خامسة','25%'),priced('شريحة سادسة','27.5%'),priced('خصم شخصي','20 ألف جنيه','undated'),priced('حد الإعفاء','30 ألف جنيه','undated')]
const BUILTIN=[{id:'income-tax',name:'ضريبة الدخل',fees:EIGHT},{id:'plain',name:'خدمة بلا رسوم مسعّرة',fees:[{label:'الرسم',price:'',state:'not_published',verdictText:'الجهة مش ناشرة تعريفة'}]}]

test('a verdict row cannot replace eight priced rows, and the refusal names both sides', () => {
  const merged=mergeServiceCatalog(BUILTIN,[{id:'income-tax',fees:[verdict()]}])
  const row=merged.find(r=>r.id==='income-tax')
  assert.equal(row.fees.length,8)
  assert.deepEqual(row.fees,EIGHT)
  assert.equal(row.feesRefused.reason,'no-priced-row')
  assert.equal(row.feesRefused.hiddenRows.length,8)
  assert.deepEqual(row.feesRefused.hiddenRows[0],{label:'شريحة أولى',price:'10%',state:'current'})
  assert.deepEqual(row.feesRefused.verdictRows[0],{label:'الرسم',state:'not_published',verdict:'مفيش تعريفة منشورة'})
  assert.equal(row.feesRefused.sourceUrl,'https://digital.gov.eg/categories/terms/x')
  assert.equal(row.feesRefused.readAt,'2026-12-06')
  assert.match(row.feesRefused.message,/8/)
  assert.match(row.feesRefused.message,/شريحة أولى/)
  assert.match(row.feesRefused.message,/10%/)
  assert.match(row.feesRefused.message,/مفيش تعريفة منشورة/)
})

test('the person-set marker lets the replacement through and never reaches the merged row', () => {
  const merged=mergeServiceCatalog(BUILTIN,[{id:'income-tax',fees:[verdict()],feesReplaced:true}])
  const row=merged.find(r=>r.id==='income-tax')
  assert.deepEqual(row.fees,[verdict()])
  assert.equal('feesRefused' in row,false)
  assert.equal('feesReplaced' in row,false)
})

test('a shorter priced array is refused without the marker and allowed with it', () => {
  const two=[priced('أ','1 ج'),priced('ب','2 ج')]
  const refused=mergeServiceCatalog(BUILTIN,[{id:'income-tax',fees:two}]).find(r=>r.id==='income-tax')
  assert.deepEqual(refused.fees,EIGHT)
  assert.equal(refused.feesRefused.reason,'fewer-priced-rows')
  assert.equal(refused.feesRefused.verdictRows.length,2)
  const allowed=mergeServiceCatalog(BUILTIN,[{id:'income-tax',fees:two,feesReplaced:true}]).find(r=>r.id==='income-tax')
  assert.deepEqual(allowed.fees,two)
})

test('an equal-length priced rewrite is a correction and needs no marker', () => {
  const rewritten=EIGHT.map((row,index)=>priced('صف '+index,'9 ج','undated'))
  const row=mergeServiceCatalog(BUILTIN,[{id:'income-tax',fees:rewritten}]).find(r=>r.id==='income-tax')
  assert.deepEqual(row.fees,rewritten)
  assert.equal('feesRefused' in row,false)
})

test('an empty array cannot delete the priced rows either', () => {
  const row=mergeServiceCatalog(BUILTIN,[{id:'income-tax',fees:[]}]).find(r=>r.id==='income-tax')
  assert.deepEqual(row.fees,EIGHT)
  assert.equal(row.feesRefused.reason,'no-priced-row')
})

test('a fees field that is not a list is refused rather than spread over the row', () => {
  const row=mergeServiceCatalog(BUILTIN,[{id:'income-tax',fees:'غير متاح'}]).find(r=>r.id==='income-tax')
  assert.deepEqual(row.fees,EIGHT)
  assert.equal(row.feesRefused.reason,'not-a-list')
})

test('a row with no priced rows of its own still takes the verdict', () => {
  const row=mergeServiceCatalog(BUILTIN,[{id:'plain',fees:[verdict('الجهة مش ناشرة تعريفة')]}]).find(r=>r.id==='plain')
  assert.deepEqual(row.fees,[verdict('الجهة مش ناشرة تعريفة')])
  assert.equal('feesRefused' in row,false)
})

test('the rest of the row still merges while the fees field is refused, and the built-in stays untouched', () => {
  const merged=mergeServiceCatalog(BUILTIN,[{id:'income-tax',name:'ضريبة الدخل بعد التحديث',fees:[verdict()]}])
  const row=merged.find(r=>r.id==='income-tax')
  assert.equal(row.name,'ضريبة الدخل بعد التحديث')
  assert.deepEqual(row.fees,EIGHT)
  assert.equal(BUILTIN[0].fees.length,8)
  assert.equal(BUILTIN[0].name,'ضريبة الدخل')
  assert.equal(EIGHT[0].state,'current')
})

test('a row that carries no fees field merges exactly as it did before', () => {
  const row=mergeServiceCatalog(BUILTIN,[{id:'income-tax',name:'اسم محدث'}]).find(r=>r.id==='income-tax')
  assert.equal(row.name,'اسم محدث')
  assert.equal('feesRefused' in row,false)
  assert.deepEqual(row.fees,EIGHT)
})

test('refusedFeeReplacements lists what a dashboard has to show, and skips rows that are fine', () => {
  const list=refusedFeeReplacements(BUILTIN,[{id:'income-tax',fees:[verdict()]},{id:'plain',fees:[verdict('الجهة مش ناشرة تعريفة')]},{id:'not-built-in',name:'سحابي',fees:[verdict()]}])
  assert.deepEqual(list.map(row=>[row.id,row.reason]),[['income-tax','no-priced-row']])
  assert.equal(list[0].name,'ضريبة الدخل')
  assert.deepEqual(refusedFeeReplacements(BUILTIN,null),[])
})

test('the message builder names the hidden row and the verdict it would have written', () => {
  const message=feesRefusalMessage([{label:'شريحة أولى',price:'10%',state:'current'}],[{label:'الرسم',state:'not_published',verdict:'مفيش تعريفة منشورة'}])
  assert.match(message,/شريحة أولى/)
  assert.match(message,/10%/)
  assert.match(message,/مفيش تعريفة منشورة/)
  assert.match(message,/الأسعار المدمجة/)
})

// The incident, reproduced on the rows that were actually hit: the overlay says there is no published tariff, and the
// priced rows the app ships have to survive it. income-tax and real-estate-tax carried state:current rows, so the
// verdict contradicted a sourced figure rather than merely hiding one; tax-card-extract carried a real zero fee,
// «بدون رسوم», which is a fact and not an absence.
test('the real income-tax row keeps its eight priced rows against the verdict that hid them', () => {
  const base=REAL_CATALOG.find(row=>row.id==='income-tax')
  assert.equal(base.fees.length,8)
  const merged=mergeServiceCatalog([base],[{id:'income-tax',fees:[verdict()]}]).find(row=>row.id==='income-tax')
  assert.equal(merged.fees.length,8)
  assert.deepEqual(merged.fees,base.fees)
  assert.equal(merged.feesRefused.reason,'no-priced-row')
  assert.equal(merged.feesRefused.hiddenRows.length,8)
})

test('the real water-tariff row keeps its thirteen rows, undated states and all', () => {
  const base=REAL_CATALOG.find(row=>row.id==='water-tariff')
  assert.equal(base.fees.length,13)
  const merged=mergeServiceCatalog([base],[{id:'water-tariff',fees:[verdict('الجهة مش ناشرة تعريفة')]}]).find(row=>row.id==='water-tariff')
  assert.equal(merged.fees.length,13)
  assert.deepEqual(merged.fees.map(row=>row.state),base.fees.map(row=>row.state))
})

test('a real zero fee is a priced row, so a verdict cannot erase it', () => {
  // 10 Dec 2026: the tax-card row carries two zero-fee rows now, issue (service 1/1) and renewal or replacement
  // (service 1/4), both from the Tax Authority services guide. The count follows the data; the guarantee does not:
  // every one of them is a priced row and no verdict may hide any of them.
  const base=REAL_CATALOG.find(row=>row.id==='tax-card-extract')
  assert.equal(base.fees.length,2)
  assert.ok(base.fees.every(fee=>fee.price==='بدون رسوم'))
  const merged=mergeServiceCatalog([base],[{id:'tax-card-extract',fees:[verdict()]}]).find(row=>row.id==='tax-card-extract')
  assert.equal(merged.fees.length,2)
  assert.ok(merged.fees.every(fee=>fee.price==='بدون رسوم'))
  assert.equal(merged.feesRefused.reason,'no-priced-row')
})
