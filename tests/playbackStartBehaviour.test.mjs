import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { jdk } from './helpers/jdk.mjs'

// These tests run the rule the audio service asks before it starts anything, instead of reading the line that asks
// it. The case that matters is sound nobody asked for: a car, a headset, the media card, audio focus coming back and
// the system restarting the service all ask the service to play, and every one of them has played the Quran in a
// quiet room. Only the page's play command and the notification's play button are a person. The one exception is a
// recitation coming back when a call that took the audio focus ends: the listener was playing it, and the phone is
// handing back what it took. That is a separate decision, mayComeBackAfterFocus, and it knows why the sound stopped.
//
// PlaybackStart has no Android types on purpose, so this is the shipped class, compiled and run by javac.

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

function run() {
  const tools = jdk()
  if (!tools) return null
  const out = mkdtempSync(join(tmpdir(), 'rafeeq-start-'))
  try {
    execFileSync(tools.javac, [
      '-encoding', 'UTF-8',
      '-d', out,
      join(ROOT, 'android-src/eg/rafeeq/app/PlaybackStart.java'),
      join(ROOT, 'tests/java/PlaybackStartCheck.java')
    ], { stdio: 'pipe' })
    const printed = execFileSync(tools.java, ['-Dfile.encoding=UTF-8', '-cp', out, 'PlaybackStartCheck'], { encoding: 'utf8' })
    return Object.fromEntries(printed.trim().split(/\r?\n/).map(line => {
      const at = line.indexOf('=')
      return [line.slice(0, at), line.slice(at + 1)]
    }))
  } finally {
    rmSync(out, { recursive: true, force: true })
  }
}

test('a live stream starts only from a press in the app or its notification', (t) => {
  const got = run()
  if (!got) { t.skip('no JDK on this machine: the rule is a Java class, and it runs where one exists'); return }
  assert.equal(got.live_app, '1', 'the page play button starts the radio')
  assert.equal(got.live_notification, '1', 'the notification play button starts the radio')
  assert.equal(got.live_media_session, '0', 'a car or a headset does not start the radio')
  assert.equal(got.live_audio_focus, '0', 'focus coming back after a call does not start the radio')
  assert.equal(got.live_system_restart, '0', 'the system restarting the service does not start the radio')
  assert.equal(got.live_null, '0', 'an origin that is not there is not a person')
})

test('a recitation starts only from a press, like everything else', (t) => {
  const got = run()
  if (!got) { t.skip('no JDK on this machine: the rule is a Java class, and it runs where one exists'); return }
  assert.equal(got.recitation_app, '1')
  assert.equal(got.recitation_notification, '1')
  assert.equal(got.recitation_media_session, '0', 'a car or a headset does not start the recitation')
  assert.equal(got.recitation_audio_focus, '1', 'a call that ended hands the recitation back')
  assert.equal(got.recitation_system_restart, '0', 'a service the system restarted does not start it back')
})

test('a recitation comes back after a call, and after nothing else', (t) => {
  const got = run()
  if (!got) { t.skip('no JDK on this machine: the rule is a Java class, and it runs where one exists'); return }
  assert.equal(got.comeback_recitation_focus_loss, '1', 'the phone took the audio for a call and gave it back')
  assert.equal(got.comeback_recitation_user, '0', 'the person pressed pause: it stays paused')
  assert.equal(got.comeback_recitation_screen_lock, '0', 'a locked screen is not a call')
  assert.equal(got.comeback_recitation_left_screen, '0', 'leaving the screen is a decision to stop')
  assert.equal(got.comeback_live_focus_loss, '0', 'a live stream has nothing to give back')
  assert.equal(got.comeback_null_cause, '0')
  assert.equal(got.comeback_null_kind, '0')
})

test('nothing loaded starts nothing, whoever asked', (t) => {
  const got = run()
  if (!got) { t.skip('no JDK on this machine: the rule is a Java class, and it runs where one exists'); return }
  assert.equal(got.nothing_loaded_live_app, '0')
  assert.equal(got.nothing_loaded_live_notification, '0')
  assert.equal(got.nothing_loaded_recitation_app, '0')
  assert.equal(got.nothing_loaded_recitation_audio_focus, '0')
  assert.equal(got.loaded_live_app, '1')
  assert.equal(got.loaded_live_media_session, '0')
  assert.equal(got.null_loaded, '0', 'a state that is not there is nothing loaded')
  assert.equal(got.null_loaded_recitation, '0')
  assert.equal(got.null_kind, '0')
})

// The rule above is only as good as its signature: two same-typed arguments next to each other compile when they are
// swapped, and a swap here turns the whole rule inside out. The enums are what makes that swap a compile error, so
// the signature itself is pinned - a boolean or a repeated type in either decision method fails this test even if the
// JDK check is skipped.
test('the decision takes named types, never two of the same', () => {
  const src = readFileSync(new URL('../android-src/eg/rafeeq/app/PlaybackStart.java', import.meta.url), 'utf8')
  assert.match(src, /public enum StreamKind \{ LIVE, RECORDED \}/)
  assert.match(src, /public enum LoadedState \{ LOADED, NOTHING_LOADED \}/)
  assert.match(src, /public enum Origin \{/)
  assert.match(src, /public static boolean mayStart\(StreamKind kind, Origin origin\)/)
  assert.match(src, /public static boolean mayResume\(StreamKind kind, LoadedState loaded, Origin origin\)/)
  const decision = src.slice(src.indexOf('public static boolean mayStart'))
  assert.doesNotMatch(decision, /\bboolean\s+(live|loaded|somethingLoaded)\b/, 'no boolean in place of a named state')
  assert.doesNotMatch(decision, /\((?:[^)]*,\s*)?(StreamKind|LoadedState|Origin)\s+\w+\s*,\s*\1\s/, 'no two adjacent parameters of the same type')
})
