import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { sumSmartExpenses, sumTransitExpenses } from '../src/utils/budgetTotals.js'

const read = p => fs.readFileSync(p, 'utf8')

test('household budget totals include valid smart expenses and reject malformed amounts', () => {
  assert.equal(sumSmartExpenses([{ amount: 20 }, { amount: '30.5' }, { amount: -5 }, { amount: 'bad' }, null]), 50.5)
  assert.equal(sumSmartExpenses(null), 0)
})

test('transit expenses support current cost schema and legacy fare schema', () => {
  assert.equal(sumTransitExpenses([{ cost: 12 }, { fare: '8' }, { cost: 'bad' }, {}]), 20)
  assert.equal(sumTransitExpenses({}), 0)
})

test('BudgetPanel (moved out of Bills) uses the real transit storage key and includes smart expenses in summaries', () => {
  const source = read('src/components/BudgetPanel.jsx')
  assert.ok(source.includes("rfq_transit_expense_log"))
  assert.ok(source.includes('monthBudget(expenses,trips,month)'))
  assert.ok(source.includes('const transitSpend=budget.transit'))
  assert.ok(source.includes('transitSpend+smartExpenseTotal'))
})

test('community transit treats microbus stands as optional route places, not mandatory providers', () => {
  const source = read('src/components/CommunityTransit.jsx')
  assert.ok(source.includes('return []'))
  assert.ok(source.includes('Microbus hubs are origin/destination places'))
  assert.ok(!source.includes('Main Microbus Hub (Optional)'))
  assert.ok(source.includes('الحصان الذهبي (Golden Horse)'))
  assert.ok(source.includes('الاتحاد العربي للنقل البري (مشغّل سوبر جيت)'))
  assert.ok(source.includes('serviceClass: form.serviceClass ||'))
})

test('nearest-place UI is limited to datasets with coordinates and never falls back to a different transport mode', () => {
  const source = read('src/components/Transit.jsx')
  assert.ok(source.includes("['community','trains','lrt','monorail','metro'].includes(sub)"))
  assert.ok(source.includes("sub==='monorail'"))
  assert.ok(source.includes('filter(hasCatalogCoordinates)'))
  assert.ok(source.includes('لا تتوفر حالياً إحداثيات موثوقة'))
})

test('community transport route types are separated for metro, BRT, LRT and monorail', () => {
  const source = read('src/components/CommunityTransit.jsx')
  for (const mode of ["id: 'metro'", "id: 'brt'", "id: 'lrt'", "id: 'monorail'"]) assert.ok(source.includes(mode), mode)
  assert.ok(source.includes("selectedMode === 'brt'"))
  assert.ok(source.includes("selectedMode === 'lrt'"))
  assert.ok(source.includes("selectedMode === 'monorail'"))
  assert.ok(source.includes("TRAIN_CLASSES || []).map(c => c.label)"))
})

test('Cairo Mall civil registry branch has the official MOI address source and no invented hours', () => {
  const source = read('src/data/places.js')
  assert.ok(source.includes('فرع سجل مدني كايرو مول (الدور الثاني)'))
  assert.ok(source.includes('https://moi.gov.eg/pdf/mobadra306.pdf'))
  assert.ok(source.includes('غير معلنة في المصدر الرسمي'))
})

test('unverified intercity and train fares are not presented as current confirmed prices', () => {
  const source = read('src/components/Transit.jsx')
  assert.ok(source.includes("item.fareVerifiedAt ? item.fare : 'السعر الحالي غير موثق"))
  // A recorded train price is only shown when it is verified; an unverified one without an exact portal sample says so.
  assert.ok(source.includes('if(!sample&&t.priceVerifiedAt)return <p className="font-bold">{`السعر المنشور: ${t.price}`}</p>'))
  assert.ok(source.includes('if(!sample)return <div className="space-y-1"><p className="font-bold">السعر الحالي غير موثق'))
  assert.ok(!source.includes('موثوقية 98%'))
})

test('community route form no longer suggests arbitrary fare chips', () => {
  const source = read('src/components/CommunityTransit.jsx')
  assert.ok(!source.includes('QUICK_FARES_BY_MODE'))
  assert.ok(source.includes('اكتب السعر لو متأكد منه فقط'))
  assert.ok(source.includes('مش معروضة لحد ما تتراجع وتتوثق'))
})


test('Admin Health dashboard includes structural dataset quality monitoring', () => {
  const source = read('src/AdminHealth.jsx')
  assert.ok(source.includes('runAllDataValidations'))
  assert.ok(source.includes('جودة بيانات التطبيق'))
  assert.ok(source.includes('لا يثبت وحده أن السعر أو الموعد'))
})
