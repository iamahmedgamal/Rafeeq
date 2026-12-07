import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { UI_TEXT } from '../src/utils/uiText.js'

const source = fs.readFileSync(new URL('../src/components/Family.jsx', import.meta.url), 'utf8')

test('every tool tile in the family grid has a section behind it', () => {
  const list = source.match(/const FAMILY_TOOL_TABS=\[([^\]]+)\]/)
  assert.ok(list, 'the tile list is a named constant')
  const keys = list[1].split(',').map(k => k.trim().replace(/'/g, '')).filter(Boolean)
  assert.ok(keys.length >= 9, `expected the nine tools, got ${keys.length}`)
  for (const key of keys) assert.ok(source.includes(`tab==='${key}'`), `no section renders for ${key}`)
  // The grid's own options must be the same set, so a tile cannot be added without a section.
  const start = source.indexOf('options={ [')
  assert.ok(start > 0, 'the tools grid lists its options inline')
  const grid = source.slice(start, start + 1200)
  const gridKeys = [...new Set([...grid.matchAll(/\['([a-z]+)'/g)].map(m => m[1]))]
  assert.deepEqual(gridKeys.slice().sort(), keys.slice().sort())
})

test('a tab with no section says so instead of rendering nothing', () => {
  assert.ok(source.includes('!FAMILY_TOOL_TABS.includes(tab)'))
  assert.ok(/القسم ده مش متاح في النسخة الحالية/.test(source))
})

test('the medications tab opens with the add action as its empty state', () => {
  const block = source.slice(source.indexOf("tab==='meds'"), source.indexOf("tab==='meds'") + 400)
  assert.ok(block.includes('إضافة دواء أو مكمل'), 'the meds tab leads with the add button')
})

test('the Pro sharing card sits above the records, not under them', () => {
  const card = source.indexOf('<FamilyHousehold')
  // The switch label is a kind key now, so the position is found by the key the component reads.
  // The shipped text of that key is still the heading the card has to sit above.
  const grid = source.indexOf("tx('family-sections-label')")
  assert.ok(card > 0 && grid > 0, 'the household card and the section switch must both be in the component')
  assert.equal(UI_TEXT['family-sections-label'], 'أقسام متابعة الأسرة', 'the switch label keeps its heading')
  assert.ok(card < grid, 'the upsell must come before the family records')
})
