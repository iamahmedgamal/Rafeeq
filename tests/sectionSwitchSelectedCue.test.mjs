import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const src = fs.readFileSync(new URL('../src/components/ui/StateViews.jsx', import.meta.url), 'utf8')

test('a selected section tile uses fill and accessible state, without an underline', () => {
  const label = src.slice(src.indexOf('{options.map(([key, name, Icon])'), src.indexOf('</div>', src.indexOf('{options.map(([key, name, Icon])')))
  assert.ok(label.includes('aria-pressed={selected}'), 'the state is exposed to assistive tech')
  assert.ok(label.includes('aria-pressed={selected}'), 'the state is exposed to assistive tech')
  assert.ok(!label.includes('underline'), 'the active tab has no underline')
  assert.match(src, /selected \? 'bg-nile text-white dark:bg-brand-deep'/, 'the active state remains visible by fill')
})
