import test from 'node:test'
import assert from 'node:assert/strict'
import {serviceForm,serviceDraft,serviceEditorProblem,serviceEditorBaseline,serviceVerdictFees} from '../src/admin/serviceEditor.js'
import {mergeServiceCatalog} from '../src/utils/serviceCatalog.js'
import {BUILTIN} from '../src/data/services.js'

// The editor writes a verdict row itself: a label, the sentence a person will read, and a source someone can open.
// A verdict with no source is an opinion, so a save without one is refused rather than stored.
const base=()=>({id:'id-card',name:'استخراج بطاقة رقم قومي',source:'https://cso.moi.gov.eg/',fees:[{label:'عادية',price:'50 ج',state:'current',sourceUrl:'https://vetogate.com/x'},{label:'مستعجلة',price:'125 ج',state:'current',sourceUrl:'https://vetogate.com/x'}]})
const filled=form=>({...form,verdictLabel:'رسم البطاقة',verdictText:'مفيش تعريفة رسمية منشورة.',verdictSource:'https://www.khadamatmisr.gov.eg/node/63'})

test('the verdict fields are written as one price-less row and are not fields of the service', () => {
  const row=base()
  const form=serviceForm(row)
  assert.equal(form.verdictLabel,'')
  const draft=serviceDraft(filled(form),row)
  const verdict=draft.patch.fees.at(-1)
  assert.equal(verdict.label,'رسم البطاقة')
  assert.equal(verdict.price,'')
  assert.equal(verdict.state,'not_published')
  assert.equal(verdict.verdictText,'مفيش تعريفة رسمية منشورة.')
  assert.equal(verdict.source,'https://www.khadamatmisr.gov.eg/node/63')
  assert.equal('verdictLabel' in draft.patch,false)
  assert.equal('verdictText' in draft.patch,false)
  assert.equal('verdictSource' in draft.patch,false)
  assert.equal(serviceEditorProblem({...row,fees:draft.patch.fees}),'')
})

test('a verdict with no source, or a source that is not a link, is refused', () => {
  const row=base()
  assert.throws(()=>serviceDraft({...filled(serviceForm(row)),verdictSource:''},row),/مصدر/)
  assert.throws(()=>serviceDraft({...filled(serviceForm(row)),verdictSource:'khadamatmisr.gov.eg'},row),/HTTPS/)
  assert.throws(()=>serviceDraft({...filled(serviceForm(row)),verdictText:''},row),/الجملة/)
  assert.throws(()=>serviceDraft({...filled(serviceForm(row)),verdictLabel:''},row),/بند/)
})

test('it coexists with the priced rows instead of quietly replacing them', () => {
  const row=base()
  const draft=serviceDraft(filled(serviceForm(row)),row)
  assert.deepEqual(draft.patch.fees.map(fee=>fee.label),['عادية','مستعجلة','رسم البطاقة'])
  assert.equal('feesReplaced' in draft.patch,false)
  const merged=mergeServiceCatalog([row],[{id:'id-card',fees:draft.patch.fees}])[0]
  assert.deepEqual(merged.fees.map(fee=>fee.label),['عادية','مستعجلة','رسم البطاقة'])
})

test('taking every price away needs the replace confirmation, and the stored row comes back unchanged', () => {
  const row=base()
  assert.throws(()=>serviceDraft({...filled(serviceForm(row)),fees:''},row),/استبدال/)
  const withMarker=serviceDraft({...filled(serviceForm(row)),fees:'',feesReplaced:true},row)
  assert.equal(withMarker.patch.feesReplaced,true)
  const stored={...row,fees:[...row.fees,{label:'رسم البطاقة',price:'',state:'not_published',verdictText:'مفيش تعريفة رسمية منشورة.',source:'https://www.khadamatmisr.gov.eg/node/63',readAt:'2026-12-06'}]}
  const loaded=serviceForm(stored)
  assert.equal(loaded.verdictLabel,'رسم البطاقة')
  assert.equal(serviceDraft(loaded,stored),null)
  assert.deepEqual(serviceVerdictFees(stored).map(entry=>entry.label),['رسم البطاقة'])
})
