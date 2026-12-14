import { fileURLToPath as nativeFilePath } from 'node:url'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { build } from 'esbuild'
import { todayIso, arDate } from '../src/utils/dateFormat.js'
import { ENR_DATED_READS as evidence } from '../src/data/enrDatedReads.js'
const require = createRequire(import.meta.url)
const root = path.resolve(nativeFilePath(new URL('..', import.meta.url)))

// The recorded read carries trip days, and a day that has gone cannot be taken. The screen must lead with the
// trips still ahead and keep the past ones whole but folded, never open on last week's trains.
// The days below come from the read itself, so this test cannot go stale when the data refreshes.

const days = Object.keys(evidence.dates).sort()
const dayAfter = iso => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10) }
const allAhead = days[0]
const firstGone = days[1] || dayAfter(days[0])
const nothingAhead = dayAfter(days[days.length - 1])

test('the day is read in the phone zone, not UTC', () => {
  assert.equal(todayIso(new Date('2026-12-08T21:30:00Z'), 'Africa/Cairo'), '2026-12-08')
  assert.equal(todayIso(new Date('2026-12-08T22:30:00Z'), 'Africa/Cairo'), '2026-12-09')
})

let frames
test('the trains section renders', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'enr-stale-'))
  try {
    const out = path.join(dir, 'render.cjs')
    const entry = `import React from 'react';import {renderToStaticMarkup as render} from 'react-dom/server';
import S from './src/components/EnrDatedSamples.jsx';
export const frames={fresh:render(<S today="${allAhead}"/>),mid:render(<S today="${firstGone}"/>),old:render(<S today="${nothingAhead}"/>)};`
    await build({ stdin: { contents: entry, resolveDir: root, loader: 'jsx' }, bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic', define: { 'import.meta.env': '{}' }, outfile: out })
    frames = require(out).frames
  } finally { fs.rmSync(dir, { recursive: true, force: true }) }
  assert.ok(frames.fresh.includes('قطار'), 'the section still draws its trips')
})

test('the reading date carries its year, so it cannot read as this month', () => {
  assert.match(frames.fresh, /(يناير|فبراير|مارس|أبريل|مايو|يونيو|يوليو|أغسطس|سبتمبر|أكتوبر|نوفمبر|ديسمبر)\s*20\d\d/)
})

test('with every day ahead of it, nothing is folded away', () => {
  assert.doesNotMatch(frames.fresh, /رحلات فاتت في القراءة دي/)
  assert.doesNotMatch(frames.fresh, /عدّى ميعادها/)
})

test('a day that has gone moves out of the list and into a closed block', () => {
  const cut = frames.mid.indexOf('رحلات فاتت في القراءة دي')
  assert.ok(cut > 0, 'the past block is there once a day has gone')
  const before = frames.mid.slice(0, frames.mid.lastIndexOf('<details', cut))
  const after = frames.mid.slice(cut)
  const goneDay = arDate(allAhead)
  assert.doesNotMatch(before, new RegExp(goneDay), 'no past trip is offered in the open list')
  assert.match(after, new RegExp(goneDay), 'the past trip is kept, whole, in the block')
  assert.match(frames.mid, /عدّى ميعادها/, 'and the screen says so above the list')
})

test('the past block is closed until it is asked for', () => {
  const details = frames.mid.slice(frames.mid.lastIndexOf('<details', frames.mid.indexOf('رحلات فاتت في القراءة دي')))
  assert.match(details, /^<details(?![^>]*\bopen\b)/, 'a past reading is not what the screen opens on')
})

test('when nothing is left ahead, the screen says so and points at today', () => {
  assert.match(frames.old, /مفيش رحلات لسه جاية في القراءة دي/)
  assert.match(frames.old, /https:\/\/obs\.enr\.gov\.eg\//)
  const cut = frames.old.indexOf('رحلات فاتت في القراءة دي')
  const open = frames.old.slice(0, frames.old.lastIndexOf('<details', cut))
  // The day is words now, and the section heading summarises the whole read («من 23 و24 نوفمبر 2026»), so a plain
  // substring search finds the day inside a range label rather than inside a trip. The check is about the trips, so
  // it reads the rows only: a day may appear in the heading, never as a row of the open list. Ahmed, 9 Dec.
  const rows = open.slice(open.search(/<(ol|table)\b/))
  const dayPattern = d => new RegExp(arDate(d).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  for (const d of days) assert.doesNotMatch(rows, dayPattern(d), 'no past trip is in the open list')
})
