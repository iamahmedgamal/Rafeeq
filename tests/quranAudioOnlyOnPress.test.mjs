import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readerRestoreFromService } from '../src/utils/readerQueueRestore.js'

// «لوحده على فكرة بيسمع القرآن... ما أعرفش بيسمع لوحده إزاي». Sound has to start from a press of play and from
// nothing else. These run the player against a fake bridge and count what it asks the phone to do, so a resume that
// nobody pressed shows up as a call instead of hiding in a screen.

const calls = []
globalThis.window = {
  Capacitor: {
    isNativePlatform: () => true,
    Plugins: {
      MediaNotif: {
        playUrl: async p => { calls.push(['playUrl', p.url]); return true },
        resumeNative: async () => { calls.push(['resumeNative']); return true },
        pauseNative: async () => { calls.push(['pauseNative']); return true },
        stopNative: async () => { calls.push(['stopNative']); return true },
        appendQueue: async () => {},
        addListener: async () => ({ remove() {} }),
        getPlaybackState: async () => ({ state: 'idle', url: '', index: -1, queueLength: 0, source: '' })
      }
    }
  }
}

const player = await import('../src/utils/quranPlayer.js')

test('a resume with nothing loaded does not ask the phone to start anything', () => {
  calls.length = 0
  player.resumeRecitation()
  assert.deepEqual(calls, [], 'no call to the service')
  assert.equal(player.playerState().playing, false)
})

test('reading the service state on open never starts sound', async () => {
  calls.length = 0
  await player.syncWithService()
  assert.deepEqual(calls, [])
})

test('a press of play does start, and the same resume afterwards is the person pressing it again', async () => {
  calls.length = 0
  const ok = await player.playRecitation({ url: 'https://cdn.example/001.mp3', source: 'reader', title: 'الفاتحة' })
  assert.equal(ok, true)
  assert.deepEqual(calls, [['playUrl', 'https://cdn.example/001.mp3']])
  assert.equal(player.playerState().playing, true)
  calls.length = 0
  player.pauseRecitation()
  player.resumeRecitation()
  assert.deepEqual(calls, [['pauseNative'], ['resumeNative']])
})

test('after a stop, a stray resume cannot bring the last recitation back', () => {
  player.stopRecitation()
  calls.length = 0
  player.resumeRecitation()
  assert.deepEqual(calls, [])
  assert.equal(player.playerState().playing, false)
})

test('a paused recitation restores its page but is not reported as playing', () => {
  const snapshot = {
    state: 'paused',
    source: 'reader',
    index: 1,
    queue: [
      { url: 'https://cdn.example/001.mp3', meta: '{"page":1,"idx":1}' },
      { url: 'https://cdn.example/002.mp3', meta: '{"page":1,"idx":2}' }
    ]
  }
  const restore = readerRestoreFromService(snapshot)
  assert.deepEqual(restore.at, { page: 1, idx: 2 })
  assert.equal(restore.playing, false, 'paused is not playing')
  assert.equal(readerRestoreFromService({ ...snapshot, state: 'playing' }).playing, true)
  assert.equal(readerRestoreFromService({ ...snapshot, state: 'loading' }).playing, true)
})

test('the reader shows what the service reported, not "playing" by default', () => {
  const worship = readFileSync(new URL('../src/components/Worship.jsx', import.meta.url), 'utf8')
  assert.match(worship, /setPlayingAudio\(restore\.playing\)/)
  assert.doesNotMatch(worship, /playingModeRef\.current = 'page'\s*\n\s*setPlayingAudio\(true\)/)
})

test('the phone refuses a resume that has nothing loaded behind it', () => {
  const service = readFileSync(new URL('../android-src/eg/rafeeq/app/RafeeqAudioService.java', import.meta.url), 'utf8')
  const resume = service.slice(service.indexOf('private void resumePlayback(PlaybackStart.Origin origin)'), service.indexOf('private void stopPlayer()'))
  const guard = resume.indexOf('if (!PlaybackStart.mayResume(kind, loaded, origin)) return;')
  assert.ok(guard > -1, 'the guard is there')
  // "Nothing loaded" is still the queue and the url the service remembers, computed before the rule is asked.
  assert.ok(resume.indexOf('boolean somethingLoaded = !queue.isEmpty() || (curUrl != null && !curUrl.isEmpty())') > -1,
    'something loaded means a queue or a remembered url')
  assert.ok(resume.indexOf('PlaybackStart.StreamKind kind = liveStream ? PlaybackStart.StreamKind.LIVE : PlaybackStart.StreamKind.RECORDED') > -1,
    'the stream kind is named, not a bare boolean')
  assert.ok(resume.indexOf('PlaybackStart.LoadedState loaded = somethingLoaded ? PlaybackStart.LoadedState.LOADED : PlaybackStart.LoadedState.NOTHING_LOADED') > -1,
    'the loaded state is named, not a bare boolean')
  assert.ok(guard < resume.indexOf('startUrl(curUrl)'), 'the guard runs before anything is started')
  assert.ok(guard < resume.indexOf('player.start()'), 'the guard runs before the player is started')
})
