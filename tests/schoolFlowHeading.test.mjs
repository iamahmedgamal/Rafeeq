import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { SCHOOL_FLOWS } from '../src/data/schoolFlows.js'

// Ahmed, 9 Dec: the flow name was painted as a 40×40 badge and spilled over the age box and the steps heading,
// so nothing under it could be read. A sentence heading must size itself to its text.
test('the school flow heading is a heading, not a fixed-size badge', () => {
  const src = readFileSync('src/components/Schools.jsx', 'utf8')
  const line = src.split('\n').find(l => l.includes('{curFlow.label}')) || ''
  assert.ok(line, 'the flow heading disappeared')
  assert.ok(!/h-10 w-10|h-10\b.*w-10\b|place-items-center/.test(line), 'the flow heading is still a fixed-size box')
  assert.ok(!/grid/.test(line), 'the flow heading still uses the icon-badge layout')
  const longest = SCHOOL_FLOWS.map(f => String(f.label || '').length).sort((a, b) => b - a)[0]
  assert.ok(longest > 20, 'the labels got short, re-check whether the badge layout is safe')
})
