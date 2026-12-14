import { fileURLToPath as nativeFilePath } from 'node:url'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { createRequire } from 'node:module'
import { build } from 'esbuild'
const require = createRequire(import.meta.url)
const root = path.resolve(nativeFilePath(new URL('..', import.meta.url)))

// Two defects that every source-string test in this repo would have missed, so these render the components:
// a route the saved read never recorded must show no numbers at all, and the day board must answer about the
// route the tab's search box holds, with nothing outside it able to close it.

async function load(entry, name) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `trains-${name}-`))
  try {
    const out = path.join(dir, `${name}.cjs`)
    await build({ stdin: { contents: entry, resolveDir: root, loader: 'jsx' }, bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic', define: { 'import.meta.env': '{}' }, outfile: out, logLevel: 'silent' })
    return require(out)
  } finally { fs.rmSync(dir, { recursive: true, force: true }) }
}

const samples = await load(`import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';import Samples from './src/components/EnrDatedSamples.jsx';export const r=p=>renderToStaticMarkup(React.createElement(Samples,p))`, 'samples')
const board = await load(`import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';import Board from './src/components/EnrDayBoard.jsx';export const r=p=>renderToStaticMarkup(React.createElement(Board,p))`, 'board')

test('a route the read never recorded shows no numbers from another route', () => {
  const markup = samples.r({ fromName: 'محطة مش مسجلة', toName: 'محطة تانية مش مسجلة', today: '2026-11-23' })
  assert.match(markup, /مفيش قراءة مسجلة للمسار ده/, 'the read says it has nothing for this route')
  assert.doesNotMatch(markup, /ج\.م/, 'no fare is printed for a route the read does not hold')
  assert.doesNotMatch(markup, /قطار <bdi>/, 'and no train card from another route')
  assert.doesNotMatch(markup, /المدة <bdi>/, 'no duration either')
})

test('a route the read does hold prints its own stations and its numbers', () => {
  const markup = samples.r({ fromName: 'القاهرة', toName: 'المنصورة', today: '2026-11-23' })
  assert.match(markup, /data-testid="enr-read-route"/, 'the route the numbers belong to is on the screen')
  assert.match(markup, /القاهرة ← المنصورة/, 'and it is the route the box asked for')
  assert.match(markup, /ج\.م/, 'the recorded fares are shown for a route the read holds')
  assert.doesNotMatch(markup, /مفيش قراءة مسجلة للمسار ده/)
})

test('the day board answers about the shared route, and nothing outside it closes the board', () => {
  const src = fs.readFileSync(path.join(root, 'src/components/EnrDayBoard.jsx'), 'utf8')
  assert.equal(src.includes('focusStation'), false, 'the board takes no station from anywhere but the shared box')
  const same = board.r({ fromName: 'القاهرة', toName: 'القاهرة', date: '2026-11-23' })
  assert.match(same, /المحطة اللي بتركب منها هي نفسها اللي بتنزل فيها/, 'it reads the route it was handed')
  const open = board.r({ fromName: 'القاهرة', toName: 'الاسكندريه', date: '2026-11-23' })
  assert.doesNotMatch(open, /التوافر مش متأكد/, 'a valid shared route is never closed by a station from somewhere else')
})
