import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed, 9 Dec: the primary button in «أهدافك» measured rgb(149,193,188) on white text, 1.98:1 - it was disabled
// and faded with opacity, so a working app looked broken. A disabled control must read as deliberately off: a
// neutral surface, not a washed-out brand colour.
test('a disabled primary button is neutral, not a faded brand tone', () => {
  const goals = readFileSync('src/components/Goals.jsx', 'utf8')
  const line = goals.split('\n').find(l => l.includes("t('goals-add-button')")) || ''
  assert.ok(line, 'the add-goal button disappeared')
  assert.ok(!/disabled:opacity-\d+/.test(line), 'the button still fades the brand colour with opacity')
  assert.match(line, /disabled:bg-slate-200/, 'the disabled state has no neutral surface')
  assert.match(line, /disabled:text-slate-500/, 'the disabled label has no readable tone')
})
