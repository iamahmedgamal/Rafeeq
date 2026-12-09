import test from 'node:test'
import assert from 'node:assert/strict'
import { BUILTIN } from '../src/data/services.js'
import { docIf, docText } from '../src/utils/serviceTemplate.js'

const fines = BUILTIN.find(s => s.id === 'traffic-fines')

// The papers checklist of the traffic-fines screen read «0 من 4», and two of the four rows were our own notes
// about the source pages («لا نعمم ذلك على كل طرق السداد»): a person was asked to tick analysis as a document.
test('the papers list holds papers, not our notes about the pages', () => {
  const unconditional = fines.docs.filter(d => !docIf(d)).map(docText)
  assert.equal(unconditional.length, 2, 'two papers are required of everyone')
  for (const row of unconditional) {
    assert.doesNotMatch(row, /لا نعمم|التعارض محفوظ|لم نثبت/, `a paper row carries our reasoning: ${row}`)
  }
})

test('the routes that need no paper keep the fact as a conditional row', () => {
  const conditional = fines.docs.filter(d => docIf(d))
  assert.equal(conditional.length, 2, 'the payment and the grievance each keep their note')
  assert.match(docIf(conditional[0]), /تسدد/, 'the payment note is conditional on paying')
  assert.match(docIf(conditional[1]), /تظلم/, 'the grievance note is conditional on filing one')
  assert.match(docText(conditional[0]), /لا يوجد مستندات/, 'the note still says the page lists no documents')
})
