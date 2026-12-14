import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

// The recitation queue is topped up while the app is in the foreground. Two top-ups can overlap on a slow page
// fetch, and a page can be sent again after the app was reopened, so an append that adds what is already queued
// makes the recitation repeat those ayahs. These tests run the two places that decide that, not the source lines.

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

function jdk() {
  const candidates = [
    process.env.JAVAC,
    process.env.JAVA_HOME ? join(process.env.JAVA_HOME, 'bin', 'javac') : null,
    'javac'
  ].filter(Boolean)
  for (const javac of candidates) {
    try {
      execFileSync(javac, ['-version'], { stdio: 'ignore' })
      const java = javac.includes('/') ? join(dirname(javac), 'java') : 'java'
      if (javac.includes('/') && !existsSync(java)) continue
      return { javac, java }
    } catch {}
  }
  return null
}

test('the service adds only the entries the queue does not already hold', (t) => {
  const tools = jdk()
  if (!tools) { t.skip('no JDK on this machine: the append rule is a Java class, and it runs where one exists'); return }
  const out = mkdtempSync(join(tmpdir(), 'rafeeq-append-'))
  try {
    execFileSync(tools.javac, [
      '-encoding', 'UTF-8',
      '-d', out,
      join(ROOT, 'android-src/eg/rafeeq/app/PlaybackQueue.java'),
      join(ROOT, 'tests/java/PlaybackQueueCheck.java')
    ], { stdio: 'pipe' })
    const printed = execFileSync(tools.java, ['-cp', out, 'PlaybackQueueCheck'], { encoding: 'utf8' })
    const got = Object.fromEntries(printed.trim().split(/\r?\n/).map(line => {
      const at = line.indexOf('=')
      return [line.slice(0, at), line.slice(at + 1)]
    }))
    // [b, c, c, d] against [a, b]: only c and d are new, and the repeated c is added once.
    assert.equal(got.mixed, '1,3')
    assert.equal(got.allKnown, '')
    assert.equal(got.emptyExisting, '0')
    assert.equal(got.emptyIncoming, '')
    assert.equal(got.blanks, '2')
  } finally {
    rmSync(out, { recursive: true, force: true })
  }
})

async function loadPlayer(caseName) {
  const appended = []
  const plugin = {
    getPlaybackState: async () => ({ state: 'idle', title: '', url: '', index: -1, queueLength: 0, source: '', queue: [] }),
    addListener: async () => ({ remove() {} }),
    playUrl: async () => {},
    stopNative: async () => {},
    pauseNative: async () => {},
    resumeNative: async () => {},
    appendQueue: async payload => { appended.push((payload?.queue || []).map(item => item.url)) }
  }
  globalThis.window = { Capacitor: { isNativePlatform: () => true, Plugins: { MediaNotif: plugin } } }
  const player = await import(`../src/utils/quranPlayer.js?case=${caseName}`)
  return { player, appended }
}

test('the page appends only ayahs the queue does not already hold', async () => {
  const { player, appended } = await loadPlayer('append')
  await player.playRecitation({ url: 'https://cdn/a.mp3', source: 'reader', queue: [{ url: 'https://cdn/a.mp3' }] })
  player.appendRecitationQueue([{ url: 'https://cdn/b.mp3' }, { url: 'https://cdn/c.mp3' }])
  assert.deepEqual(appended, [['https://cdn/b.mp3', 'https://cdn/c.mp3']])
  // The page is now on a, b, c. A second top-up that overlaps it adds only what is new, and a repeat inside the
  // same call is added once.
  player.appendRecitationQueue([{ url: 'https://cdn/c.mp3' }, { url: 'https://cdn/d.mp3' }, { url: 'https://cdn/d.mp3' }])
  assert.deepEqual(appended[1], ['https://cdn/d.mp3'])
  // Nothing new means the service is not told anything at all.
  player.appendRecitationQueue([{ url: 'https://cdn/a.mp3' }, { url: 'https://cdn/d.mp3' }])
  assert.equal(appended.length, 2)
  // And the page's own view of the queue has no duplicates.
  const urls = player.playerState().queue.map(item => item.url)
  assert.deepEqual(urls, ['https://cdn/a.mp3', 'https://cdn/b.mp3', 'https://cdn/c.mp3', 'https://cdn/d.mp3'])
})
