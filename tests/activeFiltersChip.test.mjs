import { fileURLToPath as nativeFilePath } from 'node:url'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { build } from 'esbuild'

// Two filters left the board empty and the screen said so without offering a way back: the reader had to find the
// chips he had turned on and turn each one off. The chip in the empty state names how many are on and clears them in
// one tap. Rendered here for the words, and called directly for the tap, so both halves of the promise are checked.
const require = createRequire(import.meta.url)
const root = path.resolve(nativeFilePath(new URL('..', import.meta.url)))

async function load() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'filters-chip-'))
  const entry = `import React from 'react';import {renderToStaticMarkup as render} from 'react-dom/server';
import {ActiveFiltersChip as C} from './src/components/ui/ActiveFiltersChip.jsx';
export const Chip=C;export const html=(p)=>render(<C {...p}/>);`
  const out = path.join(dir, 'chip.cjs')
  await build({ stdin: { contents: entry, resolveDir: root, loader: 'jsx' }, bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic', define: { 'import.meta.env': '{}' }, outfile: out })
  return require(out)
}

// Depth-first walk of the element tree the component returns, so the tap can be fired without a DOM.
function findButton(node) {
  if (!node || typeof node !== 'object') return null
  if (Array.isArray(node)) {
    for (const child of node) { const hit = findButton(child); if (hit) return hit }
    return null
  }
  if (node.type === 'button') return node
  return findButton(node.props?.children)
}

test('with no filter on there is no chip', async () => {
  const { html } = await load()
  assert.equal(html({ count: 0, hasRows: false, onClear: () => {} }), '', 'nothing to clear, nothing to say')
})

test('with rows on screen there is no chip, however many filters are on', async () => {
  const { html } = await load()
  assert.equal(html({ count: 2, hasRows: true, onClear: () => {} }), '', 'the chip belongs to the empty state only')
})

test('an empty list under two filters says how many and offers one tap', async () => {
  const { html } = await load()
  const out = html({ count: 2, hasRows: false, onClear: () => {} })
  assert.ok(out.includes('الفلاتر شغّالة: 2 — امسحها'), 'the words say the number and the way out')
  assert.equal(/[٠-٩]/.test(out), false, 'Latin digits, not Arabic-Indic')
  assert.match(out, /<button[^>]*type="button"/, 'it is a button, not a decorated div')
  assert.match(out, /min-h-11/, 'a 44px tap target')
  assert.match(out, /dark:/, 'it has a dark-theme shape')
  assert.match(out, /aria-label="امسح الفلاتر \(2\)"/, 'the number reaches a screen reader too')
})

test('one filter reads as one, not as a generic plural', async () => {
  const { html } = await load()
  assert.ok(html({ count: 1, onClear: () => {} }).includes('الفلاتر شغّالة: 1 — امسحها'))
})

test('tapping it clears the filters once', async () => {
  const { Chip } = await load()
  let cleared = 0
  const button = findButton(Chip({ count: 3, hasRows: false, onClear: () => { cleared += 1 } }))
  assert.ok(button, 'the chip is a button')
  button.props.onClick()
  assert.equal(cleared, 1, 'one tap, one clear')
})

test('in English it says the same thing in English', async () => {
  const { html } = await load()
  const out = html({ count: 2, lang: 'en', onClear: () => {} })
  assert.ok(out.includes('2 filters on — clear'), 'the English UI gets English, not Arabic')
  assert.equal(out.includes('الفلاتر'), false, 'no Arabic leaks into the English label')
  assert.ok(html({ count: 1, lang: 'en', onClear: () => {} }).includes('1 filter on — clear'), 'one filter, singular')
  // Rendered inside an RTL page the English label came out as «filter on — clear 1»: the number jumped to the end.
  // The chip carries its own direction, so the count stays where the sentence puts it whichever way the page runs.
  assert.match(out, /dir="ltr"/, 'the English chip sets its own direction')
  assert.match(html({ count: 2, onClear: () => {} }), /dir="rtl"/, 'the Arabic chip says RTL explicitly')
})

test('without a way to clear it, it does not render a dead control', async () => {
  const { html } = await load()
  assert.equal(html({ count: 2, hasRows: false }), '', 'no handler, no chip')
})
