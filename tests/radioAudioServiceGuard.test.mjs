import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../android-src/eg/rafeeq/app/RafeeqAudioService.java', import.meta.url), 'utf8')

test('stale redirect lookups cannot start a second player', () => {
  assert.match(src, /private int startGen = 0;/)
  assert.match(src, /final int gen = \+\+startGen;/)
  assert.match(src, /if \(gen == startGen\) startResolvedUrl\(finalUrl\)/)
  const release = src.slice(src.indexOf('private void releasePlayer()'))
  assert.match(release.slice(0, 120), /startGen\+\+/)
})

test('an existing player is released before a new one is created', () => {
  const start = src.slice(src.indexOf('private void startResolvedUrl'))
  assert.ok(start.indexOf('player.release()') > -1 && start.indexOf('player.release()') < start.indexOf('new MediaPlayer()'))
})

test('live radio pause releases the player so resume starts a fresh stream', () => {
  const pause = src.slice(src.indexOf('private void pausePlayback'), src.indexOf('private void resumePlayback'))
  assert.match(pause, /if \(preparing \|\| liveStream\)/)
})

test('redirect lookup timeouts stay short for a quick first start', () => {
  assert.match(src, /setConnectTimeout\(3000\)/)
  assert.match(src, /setReadTimeout\(3000\)/)
})

test('frozen-position watchdog needs 3 checks so a slow live stream is not restarted needlessly', () => {
  assert.match(src, /frozenChecks >= 3/)
})
