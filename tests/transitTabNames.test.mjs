import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../src/components/Transit.jsx', import.meta.url), 'utf8')
const en = readFileSync(new URL('../src/utils/i18nContent.js', import.meta.url), 'utf8')

// A tab name has to describe what is under it. The community tab holds suggested lines, transfer tips,
// the Nile bus and the major terminals directory, so its name says lines and terminals. The public-transport
// tab keeps its wider name on purpose (the app is meant to cover every governorate) and carries a line that
// states which governorates it holds today.
test('the community tab is named for what is under it', () => {
  assert.ok(src.includes("['community',trEn('خطوط ومواقف',lang),MapPin]"))
  assert.ok(!src.includes("trEn('خطوط الناس',lang)"))
  assert.ok(en.includes("'خطوط ومواقف': 'Lines & terminals'"))
})

test('the public-transport tab keeps its name and says which governorates it holds', () => {
  assert.ok(src.includes("['buses',trEn('النقل العام',lang),Bus]"))
  assert.ok(src.includes("'خطوط النقل العام والخطوط المغذية المسجّلة في القاهرة والجيزة.'"))
})

test('the community tab says in one line what it holds', () => {
  assert.ok(src.includes('data-testid="tab-scope-line"'))
  assert.ok(src.includes("sub==='community'?'خطوط مقترحة من الناس ونصايح تحويل، وأتوبيس النيل، ودليل المواقف الكبرى والميكروباصات.'"))
})
