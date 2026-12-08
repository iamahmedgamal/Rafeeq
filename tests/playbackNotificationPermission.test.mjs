import test from 'node:test'
import assert from 'node:assert/strict'

// On Android 13 and 14 a denied notification permission hides the playback notification, and the lock-screen
// controls are drawn from that notification. The sound keeps playing, so the app becomes the only place to stop it.
// These tests drive the real player module against a stubbed bridge and check two things: that the permission is
// asked for when the person starts listening, and that whatever the answer is, the recitation still starts.

const { playRecitation } = await import('../src/utils/quranPlayer.js')

function bridge({ permission = 'granted', after = null, requestThrows = false } = {}) {
  const calls = { check: 0, request: 0, play: [] }
  globalThis.window = {
    Capacitor: {
      isNativePlatform: () => true,
      Plugins: {
        LocalNotifications: {
          checkPermissions: async () => { calls.check++; return { display: permission } },
          requestPermissions: async () => {
            calls.request++
            if (requestThrows) throw new Error('bridge did not answer')
            return { display: after ?? permission }
          }
        },
        MediaNotif: {
          getPlaybackState: async () => null,
          addListener: async () => ({ remove() {} }),
          playUrl: async payload => { calls.play.push(payload) }
        }
      }
    }
  }
  return calls
}

let counter = 0
async function start() {
  counter++
  const url = `https://cdn.mp3quran.net/audio/ar.ahmed/r1/00${counter}.mp3`
  const ok = await playRecitation({ url, title: 'سورة الفاتحة', artist: 'أحمد', source: 'listen', queue: [{ url, title: 'سورة الفاتحة' }] })
  return { ok, url }
}

test('an already granted permission is not asked for again', async () => {
  const calls = bridge({ permission: 'granted' })
  const { ok } = await start()
  assert.equal(ok, true, 'the recitation starts')
  assert.equal(calls.check, 1, 'the current state is read')
  assert.equal(calls.request, 0, 'a granted permission is not asked for again')
  assert.equal(calls.play.length, 1, 'the service is told to play')
})

test('the permission is asked for the first time the person starts listening', async () => {
  const calls = bridge({ permission: 'prompt', after: 'granted' })
  const { ok } = await start()
  assert.equal(ok, true)
  assert.equal(calls.request, 1, 'the system dialog is asked for once')
  assert.equal(calls.play.length, 1)
})

test('a permission declined once can still be asked for again', async () => {
  const calls = bridge({ permission: 'prompt-with-rationale', after: 'granted' })
  await start()
  assert.equal(calls.request, 1)
})

test('a refusal never stands between the person and the recitation', async () => {
  const calls = bridge({ permission: 'denied' })
  const { ok } = await start()
  assert.equal(ok, true, 'the sound still starts without the notification')
  assert.equal(calls.request, 0, 'a refused permission is not asked for again')
  assert.equal(calls.play.length, 1)
})

test('an answer of no leaves the sound playing', async () => {
  const calls = bridge({ permission: 'prompt', after: 'denied' })
  const { ok } = await start()
  assert.equal(ok, true)
  assert.equal(calls.request, 1, 'it was asked once')
  assert.equal(calls.play.length, 1, 'and the recitation started anyway')
})

test('a bridge that never answers does not hold up the sound', async () => {
  const calls = bridge({ permission: 'prompt', requestThrows: true })
  const { ok } = await start()
  assert.equal(ok, true, 'the recitation starts even when the permission call fails')
  assert.equal(calls.play.length, 1)
})
