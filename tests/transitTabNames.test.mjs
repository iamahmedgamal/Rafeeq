import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../src/components/Transit.jsx', import.meta.url), 'utf8')
const en = readFileSync(new URL('../src/utils/i18nContent.js', import.meta.url), 'utf8')

// A tab name has to describe what is under it. The community tab holds suggested lines, transfer tips,
// the Nile bus and the major terminals directory, so its name says lines and terminals. The public-transport
// tab keeps its wider name on purpose (the app is meant to cover every governorate) and carries a line that
// states which governorates it holds today.
test('the eight transit chips keep the locked order and names', () => {
  // Locked order (Ahmed): metro, trains, SuperJet, public transport,
  // terminals/microbuses, then BRT, capital train, monorail — matching
  // native TRANSIT_MAIN_SUBS + TRANSIT_SECONDARY_SUBS.
  const order = [...src.matchAll(/\['(metro|trains|intercity|buses|community|brt|lrt|monorail)',trEn\('([^']+)',lang\)/g)].map(m => [m[1], m[2]])
  assert.deepEqual(order, [
    ['metro', 'المترو'], ['trains', 'القطارات'], ['intercity', 'سوبر جيت'],
    ['buses', 'النقل العام'], ['community', 'مواقف وميكروباص'],
    ['brt', 'الترددي BRT'], ['lrt', 'قطار العاصمة'], ['monorail', 'المونوريل'],
  ])
  assert.ok(en.includes("'مواقف وميكروباص': 'Terminals & microbuses'"))
  assert.ok(en.includes("'سوبر جيت': 'SuperJet'"))
})

test('microbus lines live under terminals/microbuses, not public transport', () => {
  assert.ok(src.includes("{sub==='community'&&<MicrobusLines lang={lang}/>}"))
  assert.ok(!src.includes("{sub==='buses'&&<MicrobusLines"))
})

test('the public-transport tab keeps its name and says which governorates it holds', () => {
  assert.ok(src.includes("['buses',trEn('النقل العام',lang),Bus]"))
  assert.ok(src.includes("'خطوط النقل العام والخطوط المغذية المسجّلة في القاهرة والجيزة.'"))
})

test('the community tab says in one line what it holds', () => {
  assert.ok(src.includes('data-testid="tab-scope-line"'))
  assert.ok(src.includes("sub==='community'?ts('خطوط مقترحة من الناس ونصايح تحويل، وأتوبيس النيل، ودليل المواقف الكبرى والميكروباصات.')"))
})

test('train cards label departure and arrival times', () => {
  const board = readFileSync(new URL('../src/components/EnrDayBoard.jsx', import.meta.url), 'utf8')
  assert.equal((board.match(/trEn\('قيام', lang\)/g) || []).length >= 3, true)
  assert.equal((board.match(/trEn\('وصول', lang\)/g) || []).length >= 3, true)
  assert.ok(board.includes("timeCairo(train.departIso)"))
  assert.ok(board.includes("timeCairo(row.arriveIso)"))
})
