import test from 'node:test'
import assert from 'node:assert/strict'
import { listenActionBuildsQueue, listenButtonState } from '../src/utils/listenControls.js'

// The recorded complaint: stop then play again put the surah back at its first file, so the isti'adha and the
// basmala played twice. One button, three states: pause keeps the position, resume continues from it, and only
// a fresh start may build a new queue.

test('the button plays, pauses and resumes in the same place', () => {
  assert.deepEqual(listenButtonState({ playing: false, paused: false }), { label: 'تشغيل', labelEn: 'Play', action: 'play' })
  assert.deepEqual(listenButtonState({ playing: true, paused: false }), { label: 'إيقاف', labelEn: 'Stop', action: 'pause' })
  assert.deepEqual(listenButtonState({ playing: false, paused: true }), { label: 'استكمال', labelEn: 'Resume', action: 'resume' })
})

test('a paused surah is resumed, never restarted', () => {
  const paused = listenButtonState({ playing: false, paused: true })
  assert.notEqual(paused.action, 'play', 'resume must not rebuild the queue: that is what replayed the basmala')
  assert.equal(listenActionBuildsQueue(paused.action), false)
  assert.equal(listenActionBuildsQueue('play'), true)
  assert.equal(listenActionBuildsQueue('pause'), false)
})

test('playing wins over a stale paused flag', () => {
  assert.equal(listenButtonState({ playing: true, paused: true }).action, 'pause')
})

test('a missing or odd state falls back to a fresh start, not to a silent button', () => {
  assert.equal(listenButtonState().action, 'play')
  assert.equal(listenButtonState({}).action, 'play')
  assert.equal(listenButtonState({ playing: 0, paused: '' }).action, 'play')
})
