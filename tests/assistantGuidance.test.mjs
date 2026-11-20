import test from 'node:test'
import assert from 'node:assert/strict'
import { localSmartAnswer, maskPrivateQuestion } from '../src/utils/assistantGuidance.js'

test('generic travel and school questions do not guess routes, fees or schedules', () => {
  assert.match(localSmartAnswer('عايز أسافر بسوبر جيت'), /حدد منين لفين/)
  assert.match(localSmartAnswer('School fees', 'en'), /Confirm fees directly/)
  assert.doesNotMatch(localSmartAnswer('مصروفات المدارس'), /\d/)
  assert.match(localSmartAnswer('Where is Ramses metro?', 'en'), /Al-Shohadaa/)
})

test('local assistant masks common identifiers and routes dosage decisions to a clinician', () => {
  const marked=maskPrivateQuestion('ده البريد test@example.test والرقم ٠١٠١٢٣٤٥٦٧٨')
  assert.doesNotMatch(marked,/example|١٢٣٤٥٦٧٨/)
  assert.match(localSmartAnswer('جرعة الدوا للطفل كام؟'),/الطبيب أو الصيدلي/)
})
