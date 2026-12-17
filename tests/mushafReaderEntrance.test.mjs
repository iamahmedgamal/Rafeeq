import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { mushafLinkNoteShown } from '../src/utils/mushafOffline.js'

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8')
const worship = read('src/components/Worship.jsx')

// Ahmed, 13 Dec: the mushaf tab opened on a 604-page download prompt, so from the outside it read as a mushaf that
// was never built. The reader is the entrance now, the download is an action inside it, and the prompt about
// reading offline only appears when the device is offline and the page it needs is not stored.

test('entering the mushaf section opens the reader on the page it should open on', () => {
  assert.match(worship, /if \(sub === 'quran' && !readingOpen\) openPageFullScreen\(readResume\?\.page \|\| lastPage\)/, 'the section opens the reader on the resume page, or the last page read')
  // the reader is the same full-screen one the button opened before, with the same page state
  assert.match(worship, /const openPageFullScreen = pNum => \{/)
})

test('the download is not the entrance any more', () => {
  assert.ok(!/mushafPrimaryLabel = [^\n]*'حمّل وافتح'/.test(worship), 'the primary control no longer offers a download')
  assert.match(worship, /const mushafPrimaryLabel = readResume \? wt\("كمّل من هنا"\) : wt\("افتح المصحف"\)/)
  // and it is offered inside the reader, with its progress and the same resumable full run
  assert.match(worship, /data-testid="mushaf-download-in-reader"/)
  assert.match(worship, /onClick=\{\(\) => startDownload\(1, 604\)\}/, 'the reader starts the same full run, which resumes where it stopped')
  assert.match(worship, /تحميل للاستخدام بدون نت/, 'named for what it is for')
  assert.match(worship, /wt\("بيتحمّل \{n\} \/ 604", \{n: \(cachedCount\)\}\)/, 'progress is shown while it runs')
})

test('the offline prompt only appears offline, with pages missing', () => {
  assert.equal(mushafLinkNoteShown({ known: false, cachedPages: 0, busy: false, online: true }), false, 'online: the reader fetches the page')
  assert.equal(mushafLinkNoteShown({ known: false, cachedPages: 0, busy: false, online: false }), true, 'offline and nothing stored: say it')
  assert.equal(mushafLinkNoteShown({ known: false, cachedPages: 604, busy: false, online: false }), false, 'offline with everything stored: nothing to say')
  assert.match(worship, /mushafLinkNoteShown\(\{ known: linkKnown, cachedPages: cachedCount, busy: dlState\.busy, online \}\)/, 'the screen passes the connection state in')
})

test('the reader keeps the page image default, the toggle and the fallbacks', () => {
  assert.match(worship, /aria-pressed=\{!showAyahOverlay\}/, 'the صورة / آيات toggle is untouched')
  assert.match(worship, /setShowAyahOverlay\(v => !v\)/)
  assert.match(worship, /mushafPngUrl|directCandidates/, 'the PNG fallback path is untouched')
  assert.match(worship, /onError=\{\(\) => \{/, 'the image error chain is untouched')
})
