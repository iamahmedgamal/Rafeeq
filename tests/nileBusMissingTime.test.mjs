import { fileURLToPath as nativeFilePath } from 'node:url'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { build } from 'esbuild'
const require = createRequire(import.meta.url)
const root = path.resolve(nativeFilePath(new URL('..', import.meta.url)))

// An operator card can publish a class and a price and no time at all. The row must then say where to look, in
// the words the intercity bus row already uses, and never leave a label with nothing after it.
async function renderNileCard(routes) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nile-missing-'))
  const entry = `import React from 'react';import {renderToStaticMarkup as render} from 'react-dom/server';
import N from './src/components/NileBusCard.jsx';export const html=render(<N/>);`
  const out = path.join(dir, 'render.cjs')
  const plugins = []
  if (routes) plugins.push({
    name: 'nile-stub',
    setup(b) {
      b.onLoad({ filter: /[\\/]publishedAreas\.js$/ }, () => ({
        contents: `export const usePublishedNileBus=()=>(${JSON.stringify({ mode: 'الأتوبيس النهري', note: 'ملاحظة', landings: [{ name: 'مرسى', detail: '' }], caveats: 'تحذير', verifiedAt: '2026-11-29', routes })})`,
        loader: 'js'
      }))
    }
  })
  await build({ stdin: { contents: entry, resolveDir: root, loader: 'jsx' }, bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic', define: { 'import.meta.env': '{}' }, outfile: out, plugins })
  return require(out).html
}

const route = (over) => ({ id: 'nb_x', from: 'أ', to: 'ب', sources: ['https://example.test/route-proof'], returns: '', ...over })

test('a route with no published departure or duration says where to look, never a bare label', async () => {
  const html = await renderNileCard([route({ departs: '', duration: '' })])
  assert.match(html, /الانطلاق: راجع الشركة/)
  assert.match(html, /المدة: راجع الشركة/)
  assert.ok(!/الانطلاق:\s*<\/p>/.test(html), 'no departure label may be left with nothing after it')
  assert.ok(!/المدة:\s*<\/p>/.test(html), 'no duration label may be left with nothing after it')
})

test('the routes in the tree today render both lines with real content', async () => {
  const html = await renderNileCard(null)
  assert.ok(!/الانطلاق:\s*<\/p>/.test(html))
  assert.ok(!/المدة:\s*<\/p>/.test(html))
  assert.ok(!/undefined/.test(html))
})
