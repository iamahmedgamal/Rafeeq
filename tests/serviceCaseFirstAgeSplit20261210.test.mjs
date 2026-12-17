// Ahmed, 9 Dec, item 19: «الحالة الأول (أقل من 15 / 16 وأكثر) وبعدها التفاصيل، في البطاقة والجواز».
// The card already opens on the chooser and hides the price and the papers until a case is picked. What was
// missing is that on the passport the case IS the age split, and the line above the chooser said «اختار حالتك»
// to someone who does not yet know that age decides the papers and the fee. The line names the split now.
// The id card has no under-15 case in variants.js, so nothing was invented for it; the gap is in the report.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const app = fs.readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
const variants = fs.readFileSync(new URL('../src/data/variants.js', import.meta.url), 'utf8')

test('the case comes before the price and the papers', () => {
  const needCase = app.indexOf('const needCase=')
  const gate = app.indexOf('{!needCase&&<>')
  assert.ok(needCase > 0, 'the screen still computes whether a case is missing')
  assert.ok(gate > needCase, 'and hides the rest behind that answer')
  const chooser = app.indexOf('data-testid="service-pick-case"')
  assert.ok(chooser > 0 && chooser < app.indexOf('aria-label={ts("نوع الطلب والسعر")}'), 'the line above the chooser comes before the price section')
})

test('the passport cases are the age split, in the data', () => {
  assert.match(variants, /جواز لأول مرة \(15 سنة وأكتر\)/)
  assert.match(variants, /جواز لمن أقل من 15 سنة/)
})

test('the chooser line names the age split when the cases are an age split', () => {
  assert.match(app, /const ageSplitCase=vs\.some\(x=>\/أقل من 15\/\.test/, 'it reads the split from the case names, not a hardcoded service id')
  assert.match(app, /اختار سنك فوق الأول: أقل من 15 سنة، أو 15 سنة وأكتر/, 'and says it in the words the screen uses')
  assert.match(app, /اختار حالتك فوق الأول، وبعدها تشوف الرسوم والأوراق اللي تخصها/, 'the generic line stays for every other service')
})

test('the id card keeps the generic line: its data has no under-15 case to name', () => {
  const block = variants.slice(variants.indexOf("'id-card':"), variants.indexOf("'birth-cert':"))
  assert.ok(block.length > 0, 'the id card block is still in the data')
  assert.ok(!block.includes('أقل من 15'), 'no under-15 case exists for the id card, and none was invented')
})
