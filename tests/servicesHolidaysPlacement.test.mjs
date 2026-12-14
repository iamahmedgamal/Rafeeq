import { fileURLToPath as nativeFilePath } from 'node:url'
// The holiday card sits at the bottom of the papers screen, and the words on it carry three decisions:
// the badge says what it is about (the day off, not the date), the card says why it is on this screen at all, and
// the catalogue refresh line is not stacked directly under it. Each of those is a sentence a later edit can quietly
// undo, so each one is checked here.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { build } from 'esbuild'

const require = createRequire(import.meta.url)
const root = path.resolve(nativeFilePath(new URL('..', import.meta.url)))

const renderCard = async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'holidays-card-'))
  try {
    const entry = `import React from 'react';import {renderToStaticMarkup as render} from 'react-dom/server';
import H from './src/components/HolidaysCard.jsx';
export const out=render(<H/>);`
    const file = path.join(dir, 'card.cjs')
    await build({
      stdin: { contents: entry, resolveDir: root, loader: 'jsx' },
      bundle: true,
      platform: 'node',
      format: 'cjs',
      jsx: 'automatic',
      define: { 'import.meta.env': '{}' },
      outfile: file,
      plugins: [{
        name: 'no-published-overrides',
        setup(b) {
          b.onLoad({ filter: /\/publishedConfig\.js$/ }, () => ({
            contents: 'export const usePublishedConfig=(_kind,normalize)=>normalize({schemaVersion:1,items:[]})',
            loader: 'js'
          }))
        }
      }]
    })
    return require(file).out
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

test('the holiday badge names what is unconfirmed: the day off, not the date', async () => {
  const html = await renderCard()
  assert.match(html, /الإجازة لسه مش مؤكدة بقرار/)
  assert.doesNotMatch(html, /غير مؤكد/, 'a bare «غير مؤكد» next to a date reads as the date being wrong')
})

test('the card says why it is on the papers screen, and says it without being opened', async () => {
  const html = await renderCard()
  assert.match(html, /data-testid="holidays-why"/)
  assert.match(html, /المكاتب اللي بتخلّص فيها الورق بتقفل في الإجازات الرسمية/)
})

test('the catalogue refresh line is not stacked directly under the holiday card', () => {
  const app = fs.readFileSync(path.join(root, 'src/App.jsx'), 'utf8')
  const status = app.indexOf('data-testid="services-ref-status"')
  const holidays = app.indexOf('data-testid="services-holidays-block"')
  assert.ok(status > -1 && holidays > -1, 'both blocks must still be on the screen')
  assert.ok(status < holidays, 'the catalogue status line comes before the holiday card, not under it')
})
