import { fileURLToPath as nativeFilePath } from 'node:url'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { build } from 'esbuild'
import { CARD_STATES, cardStateLine } from '../src/utils/cardState.js'
const require = createRequire(import.meta.url)
const root = path.resolve(nativeFilePath(new URL('..', import.meta.url)))

async function render(propsList) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'card-state-'))
  const entry = `import React from 'react';import {renderToStaticMarkup as render} from 'react-dom/server';
import C from './src/admin/CardState.jsx';const list=${JSON.stringify(propsList)};
export const htmls=list.map(p=>render(<C {...p}>{p.child?<b>rows</b>:null}</C>));`
  const out = path.join(dir, 'card.cjs')
  await build({ stdin: { contents: entry, resolveDir: root, loader: 'jsx' }, bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic', define: { 'import.meta.env': '{}' }, outfile: out })
  return require(out).htmls
}

test('the four states are the four states, and nothing else is a state of its own', () => {
  assert.deepEqual(CARD_STATES, ['idle', 'loading', 'error', 'ready'])
})

test('a card with data draws its own content and no state line', () => {
  assert.equal(cardStateLine({ state: 'ready' }), null)
})

test('a read that failed says it failed and names the next step', () => {
  const line = cardStateLine({ state: 'error', next: 'دوس «تحديث السجل».' })
  assert.equal(line.role, 'alert')
  assert.match(line.sentence, /فشلت/)
  assert.match(line.sentence, /تحديث السجل/)
  assert.equal(line.missingNext, false)
})

test('a card nobody asked yet does not pretend the list is empty', () => {
  const line = cardStateLine({ state: 'idle', next: 'دوس «تحديث السجل».' })
  assert.equal(line.role, 'status')
  assert.match(line.sentence, /لسه ما اتحمّلش/)
  assert.doesNotMatch(line.sentence, /مفيش/)
  assert.match(line.sentence, /تحديث السجل/)
})

test('read and empty names the next step too', () => {
  const line = cardStateLine({ state: 'ready', empty: true, next: 'دوس «ابدأ التصدير» فوق.' })
  assert.equal(line.role, 'status')
  assert.match(line.sentence, /ابدأ التصدير/)
})

test('loading needs no next step, because the screen is already doing it', () => {
  const line = cardStateLine({ state: 'loading' })
  assert.equal(line.role, 'status')
  assert.equal(line.missingNext, false)
})

test('a read in flight never points at the button that is already pressed', () => {
  const line = cardStateLine({ state: 'loading', next: 'دوس «تحديث سجل التصدير».' })
  assert.doesNotMatch(line.sentence, /تحديث سجل التصدير/)
})

test('every other loader state reads as a failed read, not as an empty list', () => {
  for (const state of ['timeout', 'quota', 'offline', 'forbidden', 'unavailable', 'invalid']) {
    const line = cardStateLine({ state, next: 'دوس «تحديث السجل».' })
    assert.equal(line.role, 'alert', state)
    assert.match(line.sentence, /فشلت/, state)
  }
})

test('a state with no data and no next step is flagged rather than drawn as a dead end', () => {
  for (const state of ['error', 'idle']) {
    assert.equal(cardStateLine({ state }).missingNext, true, state)
  }
  assert.equal(cardStateLine({ state: 'ready', empty: true }).missingNext, true)
})

// Callers pass text='' for idle/loading, so the defaults are what an English panel
// actually draws there: they must follow the language, never fall back to Arabic.
test('the default sentences follow the dashboard language', () => {
  assert.equal(cardStateLine({ state: 'idle', next: 'Press refresh.', lang: 'en' }).sentence, 'Not loaded yet. Press refresh.')
  assert.equal(cardStateLine({ state: 'loading', lang: 'en' }).sentence, 'Loading…')
  assert.equal(cardStateLine({ state: 'error', next: 'Press retry.', lang: 'en' }).sentence, 'Reading from the server failed. Press retry.')
  assert.equal(cardStateLine({ state: 'ready', empty: true, next: 'Start above.', lang: 'en' }).sentence, 'Nothing here yet. Start above.')
  assert.doesNotMatch(cardStateLine({ state: 'idle', next: 'Press refresh.', lang: 'en' }).sentence, /[\u0600-\u06FF]/)
})

test('the component draws the line for a state with no data and the rows for a card with data', async () => {
  const [idle, error, ready, withRows] = await render([
    { state: 'idle', next: 'دوس «تحديث السجل».' },
    { state: 'error', next: 'دوس «تحديث السجل».' },
    { state: 'ready', empty: true, next: 'دوس «ابدأ التصدير» فوق.' },
    { state: 'ready', child: true }
  ])
  assert.match(idle, /role="status"/)
  assert.match(idle, /تحديث السجل/)
  assert.match(error, /role="alert"/)
  assert.match(error, /تحديث السجل/)
  assert.match(ready, /role="status"/)
  assert.match(ready, /ابدأ التصدير/)
  assert.equal(withRows, '<b>rows</b>')
})
