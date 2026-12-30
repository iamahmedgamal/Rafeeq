import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { jdk } from './helpers/jdk.mjs'

// These tests run the record the service writes down, instead of reading the code that writes it. A recitation with
// the screen off is where Android kills the app, and a service that comes back with nothing resumes nothing: the
// phone just goes quiet. What matters is that the queue, the entry and the position come back exactly, that a
// damaged record resumes nothing rather than the wrong ayah, and that a position past the end of the file does not
// skip an ayah the listener never heard.
//
// PlaybackResume has no Android types on purpose, so this is the shipped class, compiled and run by javac.

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

function run() {
  const tools = jdk()
  if (!tools) return null
  const out = mkdtempSync(join(tmpdir(), 'rafeeq-resume-'))
  try {
    execFileSync(tools.javac, [
      '-encoding', 'UTF-8',
      '-d', out,
      join(ROOT, 'android-src/eg/rafeeq/app/PlaybackResume.java'),
      join(ROOT, 'tests/java/PlaybackResumeCheck.java')
    ], { stdio: 'pipe' })
    const printed = execFileSync(tools.java, ['-Dfile.encoding=UTF-8', '-Dstdout.encoding=UTF-8', '-Dsun.stdout.encoding=UTF-8', '-cp', out, 'PlaybackResumeCheck'], { encoding: 'utf8' })
    return Object.fromEntries(printed.trim().split(/\r?\n/).map(line => {
      const at = line.indexOf('=')
      return [line.slice(0, at), line.slice(at + 1)]
    }))
  } finally {
    rmSync(out, { recursive: true, force: true })
  }
}

test('the record brings back the queue, the entry and the position exactly', (t) => {
  const got = run()
  if (!got) { t.skip('no JDK on this machine: the resume record is a Java class, and it runs where one exists'); return }
  assert.equal(got.decoded, '1', 'a record written by the service reads back')
  assert.equal(got.index, '1')
  assert.equal(got.pos, '41234')
  assert.equal(got.title, 'سورة البقرة · آية 5')
  assert.equal(got.artist, 'مشاري العفاسي')
  assert.equal(got.source, 'reader')
  assert.equal(got.count, '2', 'every queue entry comes back, not only the one playing')
  assert.equal(got.e0url, 'https://cdn/002005.mp3')
  assert.equal(got.e0title, 'سورة البقرة · آية 5')
  // The page identity travels with the entry, so a reopened reader lands on the same ayah.
  assert.equal(got.e0meta, '{"page":1,"idx":4}')
  assert.equal(got.e0alts, 'https://mirror2/002005.mp3,https://mirror3/002005.mp3')
  assert.equal(got.e1url, 'https://cdn/002006.mp3')
  assert.equal(got.e1alts, '0')
})

test('a title carrying separators comes back unchanged', (t) => {
  const got = run()
  if (!got) { t.skip('no JDK on this machine: the resume record is a Java class, and it runs where one exists'); return }
  assert.equal(got.escTitle, '1', 'tabs, newlines and backslashes in a title survive the round trip')
  assert.equal(got.escArtist, '1', 'an equals sign in the artist survives')
  assert.equal(got.escEntry, '1', 'a separator inside an entry does not split it')
})

test('a damaged or foreign record resumes nothing', (t) => {
  const got = run()
  if (!got) { t.skip('no JDK on this machine: the resume record is a Java class, and it runs where one exists'); return }
  assert.equal(got.badGarbage, '1')
  assert.equal(got.badVersion, '1', 'a record from another shape is dropped, not half-read')
  assert.equal(got.badNumber, '1')
  assert.equal(got.badEmpty, '1')
  assert.equal(got.badNull, '1')
  assert.equal(got.badUnknownKey, '1', 'an unknown line means the record is not understood, so it is not used')
  assert.equal(got.badOrphanAlt, '1', 'an alternative with no entry to belong to is not guessed at')
})

test('only a record with something to play resumes', (t) => {
  const got = run()
  if (!got) { t.skip('no JDK on this machine: the resume record is a Java class, and it runs where one exists'); return }
  assert.equal(got.resumeValid, '1')
  assert.equal(got.resumeOutOfRange, '0', 'an entry past the end of the queue resumes nothing')
  assert.equal(got.resumeNegative, '0')
  assert.equal(got.resumeEmpty, '0', 'an empty queue resumes nothing')
  assert.equal(got.resumeNull, '0')
})

test('the seek lands where the sound stopped, and never past the end of the file', (t) => {
  const got = run()
  if (!got) { t.skip('no JDK on this machine: the resume record is a Java class, and it runs where one exists'); return }
  assert.equal(got.posUnknownDuration, '41234', 'an unknown duration keeps the saved position')
  assert.equal(got.posWithin, '41234')
  // Resuming at or past the end would complete the entry at once and skip an ayah the listener never heard.
  assert.equal(got.posPastEnd, '179000')
  assert.equal(got.posNegative, '0')
  assert.equal(got.posZeroDuration, '5000')
})
