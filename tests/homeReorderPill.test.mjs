import { fileURLToPath as nativeFilePath } from 'node:url'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { build } from 'esbuild'

// Ahmed, 8 Dec: after he finished arranging the home sections with «تم», the «ترتيب الأقسام» pill was still on the
// screen above «الأقسام الرئيسية». It should exist only while reordering. The header is the only place those
// controls live, so the finished state is rendered here and read: no bar, no pill, no reset, no hint.
const require = createRequire(import.meta.url)
const root = path.resolve(nativeFilePath(new URL('..', import.meta.url)))

async function renderHeader(props) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'home-header-'))
  const entry = `import React from 'react';import {renderToStaticMarkup as render} from 'react-dom/server';
import H from './src/components/HomeSectionsHeader.jsx';
export const html=render(<H title="الأقسام الرئيسية" {...${JSON.stringify(props)}}/>);`
  const out = path.join(dir, 'header.cjs')
  await build({ stdin: { contents: entry, resolveDir: root, loader: 'jsx' }, bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic', define: { 'import.meta.env': '{}' }, outfile: out })
  return require(out).html
}

test('the finished state carries the heading and nothing from reorder mode', async () => {
  const html = await renderHeader({ editOrder: false, hasUserOrder: true })
  assert.ok(html.includes('الأقسام الرئيسية'), 'the heading is still there')
  assert.equal(html.includes('ترتيب الأقسام'), false, 'the arrange pill is left on the finished screen')
  assert.equal(html.includes('home-reorder-bar'), false, 'the reorder bar is left on the finished screen')
  assert.equal(html.includes('home-reorder-hint'), false, 'the drag hint is left on the finished screen')
  assert.equal(html.includes('رجّع الترتيب'), false, 'the reset control is left on the finished screen')
  assert.equal(html.includes('>تم<'), false, 'the done control is left on the finished screen')
})

test('the finished state is the same with no saved order', async () => {
  const html = await renderHeader({ editOrder: false, hasUserOrder: false })
  assert.ok(html.includes('الأقسام الرئيسية'))
  assert.equal(html.includes('home-reorder-bar'), false)
  assert.equal(html.includes('ترتيب الأقسام'), false)
})

test('while reordering the bar exists, and it is the only place the controls are', async () => {
  const html = await renderHeader({ editOrder: true, hasUserOrder: true })
  assert.ok(html.includes('home-reorder-bar'), 'the bar exists while arranging')
  assert.ok(html.includes('>تم<'), 'and ends with تم')
  assert.ok(html.includes('رجّع الترتيب الأصلي'), 'and can put the default order back')
  assert.ok(html.includes('home-reorder-hint'), 'and says how to move a card')
  assert.equal(html.includes('ترتيب الأقسام'), false, 'there is no arrange pill even while arranging: تم is the control')
  assert.equal(/disabled=""/.test(html), false, 'the reset is live because an order is saved')
})

test('the reset is disabled while there is no saved order to go back from', async () => {
  const html = await renderHeader({ editOrder: true, hasUserOrder: false })
  assert.ok(html.includes('home-reorder-bar'))
  assert.match(html, /disabled=""/, 'nothing to reset yet')
})

test('the home screen has no arrange pill of its own, and a press-and-hold is the way in', () => {
  const hub = fs.readFileSync(path.join(root, 'src/components/HomeHub.jsx'), 'utf8')
  assert.ok(hub.includes('HomeSectionsHeader'), 'the home renders the header component')
  assert.equal(hub.includes('ترتيب الأقسام'), false, 'no arrange pill is drawn anywhere in the home screen')
  assert.ok(/if\(!editOrder\)\{holdEntry\.current=true;setEditOrder\(true\)\}/.test(hub), 'holding a card enters arrange mode')
  assert.ok(/if\(holdEntry\.current\)\{holdEntry\.current=false;return\}/.test(hub), 'and the hold does not also open the section')
  // Those two lines say what a hold does. They said nothing about when it is allowed to fire, and that is where
  // it went wrong: the release listeners were registered only in arrange mode, so a normal press reached the
  // hold timer and the grid turned itself into arrange mode. Ahmed, 8 Dec.
  const up = hub.indexOf("window.addEventListener('pointerup'")
  assert.ok(up > 0, 'the release listener is registered')
  assert.equal(/!editOrder/.test(hub.slice(hub.lastIndexOf('useEffect(', up), up)), false, 'and registered while browsing too, not only in arrange mode')
  assert.ok(hub.slice(hub.indexOf('},[', up)).startsWith('},[])'), 'it attaches once for the whole screen')
})
