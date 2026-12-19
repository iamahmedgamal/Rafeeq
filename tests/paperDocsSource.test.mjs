import { fileURLToPath as nativeFilePath } from 'node:url'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { build } from 'esbuild'

// The service page says where its paper list came from; the paper page did not. A reader who opened a paper from
// a list the centre published saw a page that looked sourced while the list behind it was a centre's own wording.
// The line now travels with the paper, in the same words and the same slot (20 Dec 2026).
const require = createRequire(import.meta.url)
const root = path.resolve(nativeFilePath(new URL('..', import.meta.url)))

async function load() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'paper-docs-'))
  const entry = `import React from 'react';import {renderToStaticMarkup as render} from 'react-dom/server';
import P from './src/components/PaperGuide.jsx';
export const html=(p)=>render(<P {...p}/>);`
  const out = path.join(dir, 'paper.cjs')
  await build({
    stdin: { contents: entry, resolveDir: root, loader: 'jsx' },
    bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic',
    define: { 'import.meta.env': '{}' }, outfile: out,
  })
  return require(out)
}

const paper = { text: 'بطاقة الرقم القومي القديمة', if: '', condition: '', caseName: '' }
const noop = () => {}

test('the paper page carries the source of the list that named the paper', async () => {
  const { html } = await load()
  const source = 'قائمة مركز خدمات مصر المنشورة لبدل الفاقد؛ للتالف بمركز خدمات مصر'
  const withSource = html({
    paper, service: { id: 'id-lost', name: 'بدل فاقد أو تالف', docsSource: source },
    issuer: null, authority: null, kind: 'copy', looked: null,
    onBack: noop, onOpenService: noop, onOpenAuthority: noop,
  })
  assert.match(withSource, /data-testid="paper-docs-source"/)
  assert.ok(withSource.includes('مصدر القايمة'), 'the line names itself the way the service page does')
  assert.ok(withSource.includes(source), 'and quotes the source word for word')

  // A service that names no source prints no line: an empty slot is not a source.
  const without = html({
    paper, service: { id: 'passport', name: 'جواز السفر' },
    issuer: null, authority: null, kind: 'copy', looked: null,
    onBack: noop, onOpenService: noop, onOpenAuthority: noop,
  })
  assert.ok(!without.includes('paper-docs-source'))
  const blank = html({
    paper, service: { id: 'passport', name: 'جواز السفر', docsSource: '   ' },
    issuer: null, authority: null, kind: 'copy', looked: null,
    onBack: noop, onOpenService: noop, onOpenAuthority: noop,
  })
  assert.ok(!blank.includes('paper-docs-source'), 'whitespace is not a source')
})
