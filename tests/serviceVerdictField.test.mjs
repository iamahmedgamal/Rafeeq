import test from 'node:test'
import assert from 'node:assert/strict'
import {serviceForm,serviceDraft,serviceEditorProblem,serviceEditorBaseline,serviceVerdictFees,validServiceEditorRow} from '../src/admin/serviceEditor.js'
import {serviceHistoryEntry} from '../src/admin/serviceHistory.js'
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

test('a record that needs two verdicts can be written from the panel', () => {
  const row=base()
  const form=filled(serviceForm(row))
  const second='حكم الأونلاين | مفيش تعريفة منشورة للطلب أونلاين، والرسم بيظهر جوه الطلب. | https://digital.gov.eg/x'
  const draft=serviceDraft({...form,verdictsMore:second},row)
  const verdicts=draft.patch.fees.filter(fee=>!String(fee.price||'').trim())
  assert.deepEqual(verdicts.map(row=>row.label),['رسم البطاقة','حكم الأونلاين'])
  assert.equal(verdicts[1].source,'https://digital.gov.eg/x')
  assert.equal(verdicts[1].state,'not_published')
  // it round-trips: reopening the record puts the second verdict back in the box, one line, same three parts
  const reopened=serviceForm({...row,fees:draft.patch.fees})
  assert.equal(reopened.verdictsMore,second)
  assert.equal(serviceDraft(reopened,{...row,fees:draft.patch.fees}),null)
  // each extra verdict carries the same three-part rule as the first
  assert.throws(()=>serviceDraft({...form,verdictsMore:'حكم بلا رابط | جملة'},row),/بند \| جملة \| رابط/)
  assert.throws(()=>serviceDraft({...form,verdictsMore:'حكم | جملة | مثال'},row),/رقم 2.*مصدر/)
  assert.throws(()=>serviceDraft({...form,verdictsMore:'رسم البطاقة | جملة | https://digital.gov.eg/x'},row),/مرتين/)
})

test('a record that already holds a verdict row can still be saved or deleted', () => {
  // The save and the delete path both validate the record as it is stored. A verdict row is a fee row this editor
  // writes, so it has to pass that check - otherwise the record is stuck: no edit, no delete, only a red banner.
  const stored={...base(),fees:[{label:'رسم البطاقة',verdictText:'مفيش تعريفة رسمية منشورة.',sourceUrl:'https://www.khadamatmisr.gov.eg/node/63',state:'not_published'}]}
  assert.equal(validServiceEditorRow(stored),true)
  assert.equal(serviceHistoryEntry({serviceId:'id-card',before:stored,after:null,action:'delete',by:'owner'}).action,'delete')
  assert.equal(validServiceEditorRow({...stored,fees:[{label:'رسم',price:'42 جنيهًا'},{label:'حكم',verdictText:'مفيش تعريفة منشورة.'}]}),true)
  assert.equal(validServiceEditorRow({...stored,fees:[{label:'بلا سعر وبلا حكم'}]}),false)
  assert.equal(validServiceEditorRow({...stored,fees:[{price:'42'}]}),false)
})

test('a record the editor cannot read can still be discarded', () => {
  // The two records that had to be discarded held price-less rows with a note and no sentence - a shape the editor
  // refuses to edit on purpose. Discarding must still work: it archives the record as it stands.
  const odd={id:'criminal-record',name:'صحيفة الحالة الجنائية',fees:[{label:'مميكنة',price:'70'},{label:'ورقية عاجلة',state:'conflict',sourceNote:'تعارض في المصادر'}]}
  assert.equal(validServiceEditorRow(odd),false)
  assert.equal(serviceHistoryEntry({serviceId:'criminal-record',before:odd,after:null,action:'delete',by:'owner'}).before,odd)
  assert.throws(()=>serviceHistoryEntry({serviceId:'criminal-record',before:odd,after:odd,action:'save',by:'owner'}),/Invalid service history/)
  assert.throws(()=>serviceHistoryEntry({serviceId:'',before:odd,after:null,action:'delete',by:'owner'}),/Invalid service history/)
})

test('a stored verdict can be taken off the record by clearing its line', () => {
  // Two verdicts on the record, both shown by the form. Deleting the second line is how a person removes it; before
  // this the row came back on every save, so a verdict could be written and never taken away.
  const row={id:'x',name:'خدمة',source:'https://www.khadamatmisr.gov.eg/node/63',fees:[
    {label:'رسم البطاقة',verdictText:'مفيش تعريفة رسمية منشورة.',sourceUrl:'https://www.khadamatmisr.gov.eg/node/63',state:'not_published'},
    {label:'حكم الأونلاين',verdictText:'مفيش تعريفة منشورة للطلب أونلاين.',sourceUrl:'https://www.khadamatmisr.gov.eg/node/63',state:'not_published'},
  ]}
  const form=serviceForm(row)
  assert.equal(form.verdictLabel,'رسم البطاقة')
  assert.match(form.verdictsMore,/حكم الأونلاين/)
  assert.equal(serviceDraft(form,row),null)
  const draft=serviceDraft({...form,verdictsMore:''},row)
  assert.deepEqual(draft.patch.fees.map(f=>f.label),['رسم البطاقة'])
  assert.ok(draft.changed.includes('fees'))
  // and the first one goes the same way, through its own field
  const both=serviceDraft({...form,verdictLabel:'',verdictText:'',verdictSource:'',verdictsMore:''},row)
  assert.deepEqual(both.patch.fees,[])
})
