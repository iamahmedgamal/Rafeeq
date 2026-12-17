import test from 'node:test'
import assert from 'node:assert/strict'
import {serviceForm,serviceDraft,serviceEditorProblem,serviceEditorBaseline,serviceVerdictFees,servicePricedFeeCount,validServiceEditorRow} from '../src/admin/serviceEditor.js'
import {feeReplacementRefusal,mergeServiceCatalog,refusedFeeReplacements} from '../src/utils/serviceCatalog.js'
import {readFileSync} from 'node:fs'
import {BUILTIN} from '../src/data/services.js'

// Two layers in one fees field. The priced rows are edited as text, one «label:price» per line. A verdict row has no
// price and is not edited here at all: it is shown read-only and carried through a save untouched, so a person fixing
// eight prices cannot delete the sentence that says the authority publishes no tariff.
const verdict=(text='مفيش تعريفة منشورة')=>({label:'الرسم',state:'not_published',verdictText:text,sourceUrl:'https://digital.gov.eg/categories/terms/x',readAt:'2026-12-06',sourceReachable:true,official:true})
const incomeTax=()=>{const row=BUILTIN.find(entry=>entry.id==='income-tax');return {...row,source:'https://www.incometax.gov.eg/brackets'}}

test('the fees box holds the priced rows only, and the verdict rows are named separately', () => {
  const row={id:'a',fees:[{label:'أ',price:'1 ج'},verdict(),{label:'ب',price:'2 ج'}]}
  assert.equal(serviceForm(row).fees,'أ:1 ج\nب:2 ج')
  assert.deepEqual(serviceVerdictFees(row).map(entry=>entry.label),['الرسم'])
  assert.equal(servicePricedFeeCount(row.fees),2)
  assert.deepEqual(serviceVerdictFees({fees:'غير متاح'}),[])
})

test('the validator takes the two fee shapes this editor writes, and refuses anything else', () => {
  // It used to refuse every price-less row while the editor went on writing verdict rows, so a record that held one
  // could not be saved or deleted: the history entry validates the record as stored and threw. Both shapes now pass,
  // and a price-less row with no sentence is still refused.
  assert.equal(validServiceEditorRow({fees:[{label:'أ',price:'1 ج'}]}),true)
  assert.equal(validServiceEditorRow({fees:[{label:'أ',state:'not_published',verdictText:'مفيش'}]}),true)
  assert.equal(validServiceEditorRow({fees:[{label:'أ',state:'not_published'}]}),false)
})

test('a record is editable when every row it will not load is a verdict it can name', () => {
  assert.equal(serviceEditorProblem({id:'a',name:'خدمة',fees:[{label:'أ',price:'1 ج'}]}),'')
  assert.equal(serviceEditorProblem({id:'a',name:'خدمة',fees:[{label:'أ',price:'1 ج'},verdict()]}),'')
  assert.equal(serviceEditorProblem({id:'a',name:'خدمة',fees:[verdict()]}),'')
})

test('an unnameable price-less row refuses the record and says which row and what it was missing', () => {
  const both=serviceEditorProblem({id:'a',name:'خدمة',fees:[{label:'صف غامض'}]})
  assert.match(both,/صف غامض/)
  assert.match(both,/حالة/)
  assert.match(both,/نص حكم/)
  const noSentence=serviceEditorProblem({id:'a',name:'خدمة',fees:[{label:'صف نصه ناقص',state:'not_published'}]})
  assert.match(noSentence,/صف نصه ناقص/)
  assert.match(noSentence,/نص حكم/)
  assert.doesNotMatch(noSentence,/ناقص حالة/)
  const notAList=serviceEditorProblem({id:'a',name:'خدمة',fees:'غير متاح'})
  assert.match(notAList,/بيانات غير مدعومة/)
})

test('the editor baseline is the merged row, so it shows what the screen shows', () => {
  const base=incomeTax()
  const refused=serviceEditorBaseline(base,{id:'income-tax',fees:[verdict()]})
  assert.equal(refused.fees.length,8)
  assert.deepEqual(refused.fees,base.fees)
  const clean=serviceEditorBaseline(base,{id:'income-tax',name:'اسم محدث'})
  assert.equal(clean.name,'اسم محدث')
  assert.equal(clean.fees.length,8)
  assert.equal(serviceEditorBaseline(base,null).id,'income-tax')
  assert.equal(serviceEditorBaseline(null,{}),null)
})

test('a save carries the verdict row through untouched', () => {
  const base=incomeTax()
  const doc={id:'income-tax',name:base.name,fees:[...base.fees,verdict()]}
  const baseline=serviceEditorBaseline(base,doc)
  assert.equal(baseline.fees.length,9)
  const form=serviceForm(baseline)
  assert.equal(form.fees.split('\n').length,8)
  assert.equal(serviceDraft(form,baseline,undefined,serviceVerdictFees(doc)),null)
  const edited={...form,fees:form.fees.replace('10%','12%')}
  const draft=serviceDraft(edited,baseline,undefined,serviceVerdictFees(doc))
  assert.ok(draft.changed.includes('fees'))
  assert.equal(draft.patch.fees.length,9)
  assert.deepEqual(draft.patch.fees[8],verdict())
  assert.equal(draft.patch.fees[1].price,'12%')
  assert.equal(draft.patch.fees[1].state,'unconfirmed')
  assert.equal(draft.patch.fees[0].price,'0%')
  assert.equal(draft.patch.fees[0].state,'current')
  assert.equal('feesReplaced' in draft.patch,false)
})

test('a label that carries a colon survives a save untouched', () => {
  const base=incomeTax()
  const colonRow={label:'فوق مليون و٢٠٠ ألف: الضريبة ٢٥٪ على أول مليون',price:'27.5%',state:'current',source:'https://eta.gov.eg/x.pdf'}
  const baseline={...base,fees:[colonRow]}
  const form=serviceForm(baseline)
  assert.equal(form.fees,'فوق مليون و٢٠٠ ألف: الضريبة ٢٥٪ على أول مليون:27.5%')
  assert.equal(serviceDraft(form,baseline),null)
  const draft=serviceDraft({...form,fees:form.fees.replace('27.5%','30%')},baseline)
  assert.deepEqual(draft.patch.fees,[{...colonRow,price:'30%',state:'unconfirmed'}])
})

test('the marker is written only when a person ticked it, and a tick alone is not a change', () => {
  const base=incomeTax()
  const doc={id:'income-tax',name:base.name,fees:[...base.fees,verdict()]}
  const baseline=serviceEditorBaseline(base,doc)
  const form=serviceForm(baseline)
  const twoRows={...form,fees:form.fees.split('\n').slice(0,2).join('\n')}
  const withoutMarker=serviceDraft(twoRows,baseline,undefined,serviceVerdictFees(doc))
  assert.equal('feesReplaced' in withoutMarker.patch,false)
  assert.equal(withoutMarker.patch.fees.length,3)
  const withMarker=serviceDraft({...twoRows,feesReplaced:true},baseline,undefined,serviceVerdictFees(doc))
  assert.equal(withMarker.patch.feesReplaced,true)
  assert.equal(serviceDraft({...form,feesReplaced:true},baseline,undefined,serviceVerdictFees(doc)),null)
})

test('a refused replacement is what the editor shows, and the guard is what keeps the prices on screen', () => {
  const base=incomeTax()
  const doc={id:'income-tax',name:base.name,fees:[verdict()]}
  const merged=mergeServiceCatalog([base],[doc])[0]
  assert.equal(merged.fees.length,8)
  assert.equal(merged.feesRefused.reason,'no-priced-row')
  const baseline=serviceEditorBaseline(base,doc)
  assert.equal(baseline.fees.length,8)
  assert.equal(serviceEditorProblem(doc),'')
})

test('editor and review share one module-scope fee refusal, and the same inputs produce the same sentence', () => {
  const base=incomeTax()
  const doc={id:'income-tax',name:base.name,fees:[verdict()]}
  const refusal=feeReplacementRefusal(base,doc)
  assert.ok(refusal)
  assert.equal(refusal.message,refusedFeeReplacements([base],[doc])[0].message)
  const admin=readFileSync(new URL('../src/admin/AdminServices.jsx',import.meta.url),'utf8')
  assert.match(admin,/import \{feeReplacementRefusal,refusedFeeReplacements\} from '\.\.\/utils\/serviceCatalog'/)
  assert.match(admin,/feesRefusal=picked\?feeReplacementRefusal\(builtinRow,picked\.data\):null/)
  assert.match(admin,/<ServiceReview lang=\{lang\} review=\{review\} feesRefusal=\{review\.feesRefusal\}/)
  assert.match(admin,/function ServiceReview\(\{review,feesRefusal,busy,error,cancel,confirm,lang='ar'\}\)/)
})
