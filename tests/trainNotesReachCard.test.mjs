import { fileURLToPath as nativeFilePath } from 'node:url'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { build } from 'esbuild'
import { normalizeSiteContent, trainNoteFor } from '../src/utils/siteContent.js'

const require = createRequire(import.meta.url)
const root = path.resolve(nativeFilePath(new URL('..', import.meta.url)))
const board = fs.readFileSync(new URL('../src/components/EnrDayBoard.jsx', import.meta.url), 'utf8')
const transit = fs.readFileSync(new URL('../src/components/Transit.jsx', import.meta.url), 'utf8')

// The train-note editor on the site content screen published «ملاحظة قطار 2025» through the normalizer, the
// publisher validator and Firestore, and no screen read it back: the note reached the config and stopped there.
// These tests follow the published value all the way to the card's markup.
const published = {
  schemaVersion: 1,
  features: {},
  trainNotes: {
    '2025': { note: 'القطار متوقف في طنطا 20 دقيقة.', reviewedAt: '2026-12-16', source: 'https://enr.gov.eg/notice' },
    '903': { note: '   ', reviewedAt: '2026-12-16', source: '' },
  },
}

test('a published train note comes back from the same normalizer the screen reads', () => {
  const note = trainNoteFor(normalizeSiteContent(published), '2025')
  assert.equal(note.note, 'القطار متوقف في طنطا 20 دقيقة.')
  assert.equal(note.source, 'https://enr.gov.eg/notice')
  assert.equal(note.reviewedAt, '2026-12-16')
})

test('a note with no words in it is nothing, not an empty line', () => {
  const content = normalizeSiteContent(published)
  assert.equal(trainNoteFor(content, '903'), null, 'a blank note must not render a heading with nothing under it')
  assert.equal(trainNoteFor(content, '999'), null, 'a train with no published note renders nothing')
  assert.equal(trainNoteFor(content, ''), null)
  assert.equal(trainNoteFor(null, '2025'), null)
})

test('the note text reaches the card markup, and the card prints no source line', async () => {
  const note = trainNoteFor(normalizeSiteContent(published), '2025')
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'train-note-'))
  const entry = `import React from 'react';import {renderToStaticMarkup as render} from 'react-dom/server';
import {TrainNoteRow} from './src/components/EnrDayBoard.jsx';const note=${JSON.stringify(note)};
export const html=render(<TrainNoteRow note={note} lang="ar"/>);
export const empty=render(<TrainNoteRow note={null} lang="ar"/>);`
  const out = path.join(dir, 'note.cjs')
  await build({
    stdin: { contents: entry, resolveDir: root, loader: 'jsx' }, bundle: true, platform: 'node',
    format: 'cjs', jsx: 'automatic', define: { 'import.meta.env': '{}' }, outfile: out,
    logLevel: 'silent',
  })
  const { html, empty } = require(out)
  assert.ok(html.includes('القطار متوقف في طنطا 20 دقيقة.'), 'the published sentence is on the card')
  // Ahmed, 9 Dec: no screen prints a source line beside a row; the citation lives on the sources page. The note
  // still carries its source in the config, and the card does not print it.
  assert.ok(!html.includes('https://enr.gov.eg/notice'), 'the card does not link the row to its source')
  assert.ok(!html.includes('<a '), 'the note row is text, not a link')
  assert.equal(empty, '', 'no note, no markup')
})

test('both train cards render the note, and the screen passes what it reads', () => {
  const rows = board.split('<TrainNoteRow')
  assert.equal(rows.length - 1, 2, 'the seated card and the timetable-only card both carry the note')
  assert.ok(board.includes('trainNoteFor({ trainNotes }, train.no)'), 'the seated card looks the note up by train number')
  assert.ok(board.includes('trainNoteFor({ trainNotes }, row.no)'), 'the timetable card looks it up by train number')
  assert.ok(transit.includes('trainNotes={siteContent?.trainNotes}'), 'Transit hands the config it already reads to the board')
})
