import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { build } from 'esbuild'
import { latinDigits } from '../src/utils/digits.js'

const require = createRequire(import.meta.url)
const root = path.resolve(new URL('..', import.meta.url).pathname)

test('the school directory renders sourced Arabic-Indic address digits as Latin', async () => {
  const dir = fs.mkdtempSync(path.join(root, '.school-digits-'))
  const entry = `import React from 'react';import {renderToStaticMarkup as render} from 'react-dom/server';import Schools from './src/components/Schools.jsx';export const html=render(<Schools initialQuery="WE"/>);`
  const out = path.join(dir, 'render.cjs')
  await build({ stdin: { contents: entry, resolveDir: root, loader: 'jsx' }, bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic', define: { 'import.meta.env': '{}' }, outfile: out, external: ['firebase/*'] })
  const html = require(out).html
  assert.match(html, /<p class=\"mb-2 text-xs text-slate-500 dark:text-slate-400\">75 شارع ابن المهدي/)
  assert.doesNotMatch(html, /<p class=\"mb-2 text-xs text-slate-500 dark:text-slate-400\">٧٥ شارع ابن المهدي/)
})

test('Latin app copy remains byte-identical through latinDigits', () => {
  const text = 'متبقي 11 د'
  assert.equal(latinDigits(text), text)
})
