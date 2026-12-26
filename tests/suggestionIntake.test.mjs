import test from 'node:test'
import assert from 'node:assert/strict'
import { manualSuggestionTarget, correctionText, createOnlySuggestion } from '../src/utils/suggestionIntake.js'
import { suggestionProblem } from '../src/utils/suggestions.js'

test('manual target names the data without claiming a canonical record', () => {
  const target = manualSuggestionTarget('service', ' بطاقة   الرقم القومي ')
  assert.equal(target.kind, 'service')
  assert.equal(target.label, 'بطاقة الرقم القومي')
  assert.match(target.id, /^manual_/)
  assert.deepEqual(target, manualSuggestionTarget('service', 'بطاقة الرقم القومي'))
  assert.notEqual(target.id, manualSuggestionTarget('route', 'بطاقة الرقم القومي').id)
  assert.equal(suggestionProblem({ type: 'error', text: 'الرسوم المنشورة اتغيرت', target }), '')
  assert.notEqual(suggestionProblem({ type: 'edit', text: 'الرسوم المنشورة اتغيرت', target: manualSuggestionTarget('service', '') }), '')
  assert.equal(manualSuggestionTarget('station', 'محطة وهمية').kind, 'app')
})
test('optional evidence remains reviewer-readable text with bounded validation', () => {
  assert.equal(correctionText(' تصحيح واضح ', ''), 'تصحيح واضح')
  assert.match(correctionText('الرسوم اتغيرت', 'موقع الجهة يوم 26/12'), /مصدر أو تفاصيل التحقق/)
  assert.notEqual(suggestionProblem({
    type: 'edit', text: correctionText('x'.repeat(990), 'y'.repeat(50)),
    target: {kind: 'service', id: 'national-id'}
  }), '')
})
test('create first, no owner-only read for first write and no duplicate rewrite', async () => {
  let writes=0, reads=0
  const result=await createOnlySuggestion({create:async()=>{writes++},existingOnServer:async()=>{reads++;return false}})
  assert.equal(result,'sent'); assert.equal(writes,1); assert.equal(reads,0)
  const denied=Object.assign(new Error('denied'),{code:'permission-denied'})
  assert.equal(await createOnlySuggestion({create:async()=>{throw denied},existingOnServer:async()=>true}), 'already')
  assert.equal(await createOnlySuggestion({create:async()=>{throw denied},existingOnServer:async()=>false}), 'failed')
  assert.equal(await createOnlySuggestion({create:async()=>{throw denied},existingOnServer:async()=>{throw denied}}), 'failed')
})
test('unconfirmed offline write returns pending, never success', async () => {
  const outcome=await createOnlySuggestion({create:()=>new Promise(()=>{}),existingOnServer:async()=>false,timeoutMs:5})
  assert.equal(outcome,'pending')
})
