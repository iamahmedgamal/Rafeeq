import { fileURLToPath as nativeFilePath } from 'node:url'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { createRequire } from 'node:module'
import { build } from 'esbuild'
import { durationAr, minutesBetween } from '../src/utils/durationAr.js'
const require = createRequire(import.meta.url)
const root = path.resolve(nativeFilePath(new URL('..', import.meta.url)))

// The day board rows carry a duration and the saved-read cards did not, so the same trip was described two
// ways on one tab. This renders the real card and holds it to the read's own times.

async function loadSamples() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'enr-card-duration-'))
  try {
    const out = path.join(dir, 'samples.cjs')
    const entry = `import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';import Samples from './src/components/EnrDatedSamples.jsx';export const renderSamples=props=>renderToStaticMarkup(React.createElement(Samples,props))`
    await build({ stdin: { contents: entry, resolveDir: root, loader: 'jsx' }, bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic', define: { 'import.meta.env': '{}' }, outfile: out, logLevel: 'silent' })
    return require(out).renderSamples
  } finally { fs.rmSync(dir, { recursive: true, force: true }) }
}

test('a duration is the gap between the read\'s own times, wherever the phone is', () => {
  assert.equal(minutesBetween('2026-11-23T07:15', '2026-11-23T09:55'), 160)
  assert.equal(minutesBetween('2026-11-23T23:40', '2026-11-24T00:25'), 45)
  assert.ok(Number.isNaN(minutesBetween('', '2026-11-23T09:55')))
  assert.equal(durationAr(160), '2س 40د')
  assert.equal(durationAr(45), '45د')
  assert.equal(durationAr(180), '3س')
  assert.equal(durationAr(NaN), '')
})

test('the saved-read card prints the trip duration, like the day board row does', async () => {
  const renderSamples = await loadSamples()
  // The card is a read of its own day, so the day it is split on is pinned to the first read day.
  const markup = renderSamples({ today: '2026-11-23' })
  assert.match(markup, /المدة <bdi>2س 40د<\/bdi>/, 'train 965 runs 07:15 to 09:55 and the card says how long that is')
  assert.match(markup, /قيام <bdi>07:15<\/bdi>/, 'sanity: the card still prints the departure time')
})
