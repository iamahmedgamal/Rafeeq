// The price is a choice, not a banner: the case chips, then the request type and its price, then the papers.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')

test('the cases are one row of chips, and the chosen one is pressed', () => {
  assert.ok(app.includes('1. اختار حالتك'), 'the case step names itself')
  assert.ok(app.includes('aria-pressed={isAct}'), 'the chosen case is a pressed chip')
})

test('the type and its price sit under the case, and the papers follow', () => {
  assert.ok(app.includes('2. النوع والسعر'), 'the type step names itself')
  const type = app.indexOf('2. النوع والسعر')
  assert.ok(type < app.indexOf('empty:hidden rounded-3xl'), 'the type comes before the papers card')
})

test('the total sits under the options it totals', () => {
  assert.ok(app.indexOf('data-testid="service-total-breakdown"') > app.indexOf('data-testid="service-options"'))
})

test('the types are chips in one row, not a second grid of cards', () => {
  assert.ok(app.includes('data-testid="service-options" className="flex flex-wrap gap-1.5"'))
})

test('the official links follow the papers instead of interrupting them', () => {
  assert.ok(app.indexOf('data-testid="service-official-links"') > app.indexOf('empty:hidden rounded-3xl'), 'links come after the papers card')
})
