import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { jdk } from './helpers/jdk.mjs'

// These tests run the skip decision instead of reading it. The tests that came before matched the source line of
// skipTo, and a review emptied the whole method with all twelve of them still green: the next and previous buttons
// could have been dead and the suite would have said the playback was fine.
//
// PlaybackSkip has no Android types on purpose, so this is the shipped class, compiled and run by javac.

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

function run() {
  const tools = jdk()
  if (!tools) return null
  const out = mkdtempSync(join(tmpdir(), 'rafeeq-skip-'))
  try {
    execFileSync(tools.javac, [
      '-encoding', 'UTF-8',
      '-d', out,
      join(ROOT, 'android-src/eg/rafeeq/app/PlaybackSkip.java'),
      join(ROOT, 'tests/java/PlaybackSkipCheck.java')
    ], { stdio: 'pipe' })
    const printed = execFileSync(tools.java, ['-cp', out, 'PlaybackSkipCheck'], { encoding: 'utf8' })
    return Object.fromEntries(printed.trim().split('\n').map(line => {
      const at = line.indexOf('=')
      return [line.slice(0, at), Number(line.slice(at + 1))]
    }))
  } finally {
    rmSync(out, { recursive: true, force: true })
  }
}

test('next and previous move through the queue, and the ends behave the way the buttons always have', (t) => {
  const got = run()
  if (!got) { t.skip('no JDK on this machine: the skip decision is a Java class, and it runs where one exists'); return }
  assert.equal(got.nextFromFirst, 1, 'next on the first of three plays the second')
  assert.equal(got.nextFromMiddle, 2)
  // The end of the queue ends the recitation; it must not wrap round and restart the surah.
  assert.equal(got.nextFromLast, -1, 'next on the last entry moves nowhere')
  assert.equal(got.prevFromLast, 1)
  assert.equal(got.prevFromMiddle, 0)
  // Previous on the first entry restarts it rather than stopping the sound.
  assert.equal(got.prevFromFirst, 0, 'previous on the first entry restarts it')
})

test('a queue of one, an empty queue and the radio all move nowhere', (t) => {
  const got = run()
  if (!got) { t.skip('no JDK on this machine: the skip decision is a Java class, and it runs where one exists'); return }
  assert.equal(got.nextSingle, -1, 'a one-entry queue has no next')
  assert.equal(got.prevSingle, 0, 'a one-entry queue restarts on previous')
  assert.equal(got.nextEmpty, -1)
  assert.equal(got.prevEmpty, -1)
  // The live stream is not a queue: its buttons must not try to move inside one.
  assert.equal(got.liveNext, -1, 'next does nothing while the radio plays')
  assert.equal(got.livePrev, -1, 'previous does nothing while the radio plays')
})

test('the index arithmetic holds for staying put and for jumping more than one entry', (t) => {
  const got = run()
  if (!got) { t.skip('no JDK on this machine: the skip decision is a Java class, and it runs where one exists'); return }
  assert.equal(got.stay, 1, 'a zero delta keeps the entry it was on')
  assert.equal(got.jumpTwo, 2)
  assert.equal(got.jumpTwoPastEnd, -1, 'a jump past the end moves nowhere')
})

test('the notification and the lock screen map to next, previous, and nothing', (t) => {
  const got = run()
  if (!got) { t.skip('no JDK on this machine: the skip decision is a Java class, and it runs where one exists'); return }
  assert.equal(got.actionNext, 1, 'the next action asks for +1')
  assert.equal(got.actionPrev, -1, 'the previous action asks for -1')
  // Every other action the service receives must not be read as a skip.
  assert.equal(got.actionStop, 0)
  assert.equal(got.actionPlay, 0)
  assert.equal(got.actionNull, 0, 'a missing action is not a skip')
})
