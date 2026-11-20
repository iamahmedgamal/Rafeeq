import assert from 'node:assert/strict'
import test from 'node:test'
import { codeFromScan, normalizeProduct, productBarcode } from '../src/utils/products.js'
import { applyLiveCards, liveConfiguration, liveSection } from '../src/utils/liveControl.js'
import { validatePublication } from '../server/_publishedSettings.js'

test('EAN and UPC normalize to GTIN, and only GS1 QR text is interpreted as a URL', () => {
  assert.equal(productBarcode('4006381333931'), '04006381333931')
  assert.equal(productBarcode('٠٣٦٠٠٠٢٩١٤٥٢'), '00036000291452')
  assert.equal(productBarcode('4006381333930'), '')
  assert.equal(codeFromScan('https://id.gs1.org/01/04006381333931/21/a'), '04006381333931')
  assert.equal(codeFromScan('https://example.test/01/04006381333931'), '')
})

test('product classifications require dated product sources and cited campaign evidence', () => {
  const product = { name:'Fixture',source:'https://example.test/product',verifiedAt:'2026-06-20',classification:'unknown',gtin:'036000291452' }
  assert.equal(normalizeProduct(product).gtin, '00036000291452')
  assert.equal(normalizeProduct({...product, verifiedAt:'2026-02-31'}), null)
  assert.equal(normalizeProduct({...product, source:'https://account@example.test/'}), null)
  assert.equal(normalizeProduct({...product, classification:'listed', ownership:'Fixture'}), null)
  assert.equal(normalizeProduct({...product, classification:'reviewed', campaign:'Review', campaignSource:'https://example.test/campaign', reason:'Scope'}).classification, 'reviewed')
  assert.equal(normalizeProduct({...product, alternatives:[{name:'Fixture',source:'javascript:alert(1)'}]}), null)
})

test('published states hide known sections and reject arbitrary routes, while legacy flags only hide home cards', () => {
  const raw = { schemaVersion:1, cards:[
    {id:'transit',state:'maintenance',maintenance:'صيانة',maintenanceEn:'Back soon'},
    {id:'goals',hidden:true}, {id:'products',state:'hidden'}, {id:'ask',state:'hidden'},
    {id:'arbitrary-route',state:'active'}, {id:'inbox',state:'bogus'}
  ], banner:{target:'products'} }
  const config=liveConfiguration(raw)
  assert.deepEqual(liveSection(config,'transit','en'),{state:'maintenance',title:'',message:'Back soon'})
  assert.equal(liveSection(config,'goals').state,'active')
  assert.equal(liveSection(config,'inbox').state,'active')
  assert.deepEqual(applyLiveCards(['transit','products','goals'].map(id=>({id})),config,'ar').map(row=>row.id),['transit'])
  assert.equal(config.banner.target,'')
  assert.deepEqual(validatePublication('liveControl',raw).states,{transit:'maintenance',products:'hidden',ask:'hidden'})
})

test('indexed names cover Arabic and English whole-word starts without guessing middle letters',async()=>{
  const {productSearchKeys,productSearchText}=await import('../src/utils/products.js')
  const keys=productSearchKeys({name:'حليبٌ طازج ممتاز',nameEn:'Fresh Cream Milk',parent:'Dairy Holdings'})
  for(const text of ['ال','طازج مم','cream mi','hold','fresh cream milk']){
    if(text==='ال'){assert.ok(!keys.includes(text));continue}
    assert.ok(keys.includes(productSearchText(text)),text)
  }
  assert.ok(!keys.includes('resh'))
})
