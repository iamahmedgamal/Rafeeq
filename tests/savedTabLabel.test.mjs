import { fileURLToPath as nativeFilePath } from 'node:url'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { build } from 'esbuild'

// 9 ديسمبر 2026: قرار أحمد — العدد اللي بيتحسب لازم يبان. التست بيرندر نفس العنصر اللي التاب بيرسمه
// (SavedTabLabel) بالعدد 5 جواه، ويتأكد إن النص فيه «(5)»، وإن الصفر مش بيرسم قوسين.
const require = createRequire(import.meta.url)
const root = path.resolve(nativeFilePath(new URL('..', import.meta.url)))

async function load() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'saved-tab-'))
  const entry = `import React from 'react';import {renderToStaticMarkup as render} from 'react-dom/server';
import {SavedTabLabel as L} from './src/components/ui/SavedTabLabel.jsx';
export const html=(p)=>render(<L {...p}/>);`
  const out = path.join(dir, 'tab.cjs')
  await build({ stdin: { contents: entry, resolveDir: root, loader: 'jsx' }, bundle: true, format: 'cjs', platform: 'node', jsx: 'automatic', outfile: out, logLevel: 'silent' })
  return require(out)
}

test('تاب المحفوظات بيرسم العدد: «المحفوظات (5)»', async () => {
  const { html } = await load()
  const five = html({ en: false, count: 5 })
  assert.ok(five.includes('(5)'), 'العدد مش في النص: ' + five)
  assert.ok(five.includes('المحفوظات'), 'اسم التاب اتغيّر: ' + five)
  const zero = html({ en: false, count: 0 })
  assert.ok(!zero.includes('('), 'الصفر بيرسم قوسين: ' + zero)
  const english = html({ en: true, count: 5 })
  assert.ok(english.includes('Saved') && english.includes('(5)'), 'النسخة الإنجليزية ناقصة: ' + english)
})
