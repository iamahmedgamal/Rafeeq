import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readerMapFromServiceQueue, readerRestoreFromService } from '../src/utils/readerQueueRestore.js'

// These tests run the audio restore code instead of reading it. The three earlier ones matched source lines, and a
// review broke all three without a single test falling: the snapshot could send an empty queue, syncWithService
// could return nothing, and the reader could be told nothing about the page, all with the tests still green.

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

test('the snapshot the page reads carries the queue and every entry page identity', (t) => {
  const tools = jdk()
  if (!tools) { t.skip('no JDK on this machine: the snapshot is a Java class, and it runs where one exists'); return }
  const out = mkdtempSync(join(tmpdir(), 'rafeeq-snapshot-'))
  try {
    execFileSync(tools.javac, [
      '-encoding', 'UTF-8',
      '-d', out,
      join(ROOT, 'android-src/eg/rafeeq/app/PlaybackSnapshot.java'),
      join(ROOT, 'tests/java/PlaybackSnapshotCheck.java')
    ], { stdio: 'pipe' })
    const printed = execFileSync(tools.java, ['-cp', out, 'PlaybackSnapshotCheck'], { encoding: 'utf8' })
    const got = Object.fromEntries(printed.trim().split('\n').map(line => {
      const at = line.indexOf('=')
      return [line.slice(0, at), line.slice(at + 1)]
    }))
    assert.equal(got.state, 'playing')
    assert.equal(got.index, '1')
    assert.equal(got.queueLength, '2')
    assert.equal(got.queueSize, '2')
    assert.equal(got.source, 'reader')
    assert.equal(got.title, 'ayah 3')
    assert.equal(got.url, 'https://cdn/001003.mp3')
    // The queue itself comes back, with the page identity the reader queued each ayah for.
    assert.equal(got.entry0, 'https://cdn/001002.mp3|{"page":1,"idx":1}')
    assert.equal(got.entry1, 'https://cdn/001003.mp3|{"page":1,"idx":2}')
    // The entry being played is named by its meta, which is what the reader needs to land on the right ayah.
    assert.equal(got.meta, '{"page":1,"idx":2}')
    // Nothing playing, nothing claimed: no index, no meta, no entries.
    assert.equal(got.emptyIndex, '-1')
    assert.equal(got.emptyMeta, '')
    assert.equal(got.emptyQueueSize, '0')
    // An index past the end of the queue is not a position in it.
    assert.equal(got.pastIndex, '-1')
    assert.equal(got.pastMeta, '')
  } finally {
    rmSync(out, { recursive: true, force: true })
  }
})

// A stub of the native plugin, so the player's own code runs against a service that is already playing.
async function loadPlayer(caseName, serviceState, calls = { playUrl: 0, stopNative: 0, getPlaybackState: 0 }) {
  const plugin = {
    getPlaybackState: async () => { calls.getPlaybackState += 1; return serviceState },
    addListener: async () => ({ remove() {} }),
    playUrl: async () => { calls.playUrl += 1 },
    stopNative: async () => { calls.stopNative += 1 },
    pauseNative: async () => {},
    resumeNative: async () => {},
    appendQueue: async () => {}
  }
  globalThis.window = { Capacitor: { isNativePlatform: () => true, Plugins: { MediaNotif: plugin } } }
  // A fresh module per case: the player keeps the current track in module state.
  const player = await import(`../src/utils/quranPlayer.js?case=${caseName}`)
  return { player, calls }
}

const READER_QUEUE = [
  { url: 'https://cdn/001002.mp3', title: 'الفاتحة — آية 2', meta: '{"page":1,"idx":1}' },
  { url: 'https://cdn/001003.mp3', title: 'الفاتحة — آية 3', meta: '{"page":1,"idx":2}' }
]

test('the page takes the state and the queue of a recitation the service never stopped', async () => {
  const { player } = await loadPlayer('sync', {
    state: 'playing', title: 'الفاتحة — آية 3', url: 'https://cdn/001003.mp3', index: 1, queueLength: 2,
    source: 'reader', queue: READER_QUEUE
  })
  const snapshot = await player.syncWithService()
  const state = player.playerState()
  assert.equal(state.playing, true)
  assert.equal(state.starting, false)
  assert.equal(state.url, 'https://cdn/001003.mp3')
  assert.equal(state.title, 'الفاتحة — آية 3')
  assert.equal(state.source, 'reader')
  // The queue the service holds is now the page's, so an entry it advances to on its own has a title and a page.
  assert.equal(state.queue.length, 2)
  assert.equal(state.queue[1].meta, '{"page":1,"idx":2}')
  assert.equal(snapshot.queueLength, 2)
})

test('a play request for the track the service is already on does not start the queue again', async () => {
  const { player, calls } = await loadPlayer('adopt', {
    state: 'playing', url: 'https://cdn/001002.mp3', index: 0, queueLength: 2, source: 'reader', queue: READER_QUEUE
  })
  const ok = await player.playRecitation({
    url: 'https://cdn/001002.mp3',
    source: 'reader',
    queue: [
      { url: 'https://cdn/001002.mp3', title: 'الفاتحة — آية 2', meta: '{"page":1,"idx":1}' },
      { url: 'https://cdn/001003.mp3', title: 'الفاتحة — آية 3', meta: '{"page":1,"idx":2}' }
    ]
  })
  assert.equal(ok, true)
  assert.equal(calls.playUrl, 0, 'the service was told to start a queue that was already playing')
  assert.equal(player.playerState().playing, true)
  assert.equal(player.playerState().url, 'https://cdn/001002.mp3')
})

test('a play request for a different track still starts it', async () => {
  const { player, calls } = await loadPlayer('other', {
    state: 'playing', url: 'https://cdn/001002.mp3', index: 0, queueLength: 1, source: 'reader', queue: [READER_QUEUE[0]]
  })
  const ok = await player.playRecitation({ url: 'https://cdn/002001.mp3', source: 'listen', queue: [{ url: 'https://cdn/002001.mp3' }] })
  assert.equal(ok, true)
  assert.equal(calls.playUrl, 1, 'the new track has to be handed to the service')
})

test('the reader maps the service queue back to pages and ayahs, and refuses what it cannot trust', () => {
  const snapshot = { state: 'playing', source: 'reader', index: 1, queue: READER_QUEUE }
  const restore = readerRestoreFromService(snapshot)
  assert.deepEqual(restore.at, { page: 1, idx: 2 })
  assert.deepEqual(restore.map, [{ page: 1, idx: 1 }, { page: 1, idx: 2 }])
  assert.equal(restore.basePage, 1)
  assert.equal(restore.topPage, 1)
  // An index outside the queue opens the first entry instead of pointing nowhere.
  assert.deepEqual(readerRestoreFromService({ ...snapshot, index: 9 }).at, { page: 1, idx: 1 })
  // A surah queue has no page identity: nothing is restored, so the mushaf is not pointed at a wrong ayah.
  assert.equal(readerRestoreFromService({ ...snapshot, queue: [{ url: 'https://cdn/001.mp3', meta: '' }] }), null)
  // A meta that is not a string (an object from the bridge), or is broken JSON, is refused rather than guessed.
  assert.equal(readerMapFromServiceQueue([{ meta: { page: 1, idx: 2 } }]), null)
  assert.equal(readerMapFromServiceQueue([{ meta: '{page=1, idx=2}' }]), null)
  assert.equal(readerMapFromServiceQueue([{ meta: '{"page":0,"idx":0}' }]), null)
  assert.equal(readerMapFromServiceQueue([{ meta: '{"page":700,"idx":0}' }]), null)
  assert.equal(readerMapFromServiceQueue([]), null)
  // Another screen's recitation, and a service that is not playing anything, are not the reader's to restore.
  assert.equal(readerRestoreFromService({ ...snapshot, source: 'listen' }), null)
  assert.equal(readerRestoreFromService({ ...snapshot, state: 'idle' }), null)
  // A paused recitation is still where the person left it.
  assert.deepEqual(readerRestoreFromService({ ...snapshot, state: 'paused' }).at, { page: 1, idx: 2 })
})

test('the reader screen and the app both use the restore path', () => {
  // The mapping is tested above as a function; this only pins that the two screens call it, because a correct
  // function nobody calls restores nothing.
  const worship = readFileSync(join(ROOT, 'src/components/Worship.jsx'), 'utf8')
  assert.match(worship, /readerRestoreFromService\(st\)/)
  assert.match(worship, /setPage\(restore\.at\.page\)/)
  assert.match(worship, /setActiveAyahIdx\(restore\.at\.idx\)/)
  assert.match(worship, /readerQueueMapRef\.current = restore\.map/)
  const app = readFileSync(join(ROOT, 'src/App.jsx'), 'utf8')
  assert.match(app, /import \{ syncWithService \} from '\.\/utils\/quranPlayer'/)
  assert.match(app, /useEffect\(\(\)=>\{syncWithService\(\)\},\[\]\)/)
})
