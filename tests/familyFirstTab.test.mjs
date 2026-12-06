import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { initialFamilyTab } from '../src/utils/familyTab.js'

const isAdult = m => ['شخصي', 'الزوجة', 'الزوج', 'أم', 'أب', 'بالغ'].includes(m?.relation) || m?.role === 'adult'
test('every member an adult opens on meds', () => {
  assert.equal(initialFamilyTab([{ relation: 'شخصي' }], isAdult), 'meds')
  assert.equal(initialFamilyTab([{ relation: 'شخصي' }, { relation: 'الزوجة' }], isAdult), 'meds')
})
test('a household with a child keeps vaccines', () => {
  assert.equal(initialFamilyTab([{ relation: 'شخصي' }, { relation: 'ابن' }], isAdult), 'vaccines')
  assert.equal(initialFamilyTab([{ relation: 'ابن' }], isAdult), 'vaccines')
})
test('empty or bad input falls back to vaccines', () => {
  assert.equal(initialFamilyTab([], isAdult), 'vaccines')
  assert.equal(initialFamilyTab(null, isAdult), 'vaccines')
})
test('Family.jsx uses the helper for the initial tab', () => {
  const src = readFileSync(new URL('../src/components/Family.jsx', import.meta.url), 'utf8')
  assert.ok(src.includes("useState(()=>initialFamilyTab(members,isAdultMem))"))
})
