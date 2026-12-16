import { wt } from './worshipI18n.js'
// The one button on the listening screen: what it says, and what pressing it does.
//
// Ahmed's complaint on the recorded build was that stopping and starting again put the recitation back at the
// first file of the surah, so the isti'adha and the basmala played a second time. The button was already the
// same button (it flipped between تشغيل and إيقاف); what was missing was a third state. Stop was wired to
// stopRecitation, which throws the audio away, and the next press rebuilt the queue from the surah's first
// file. So there are three states, not two: playing → pause, paused → resume, and only a fresh start builds a
// queue. Nothing here decides the audio itself; the screen maps `action` onto the player.
export function listenButtonState(state = {}) {
  // Playing is checked first: a stale paused flag must never turn a playing recitation into a resume.
  if (state.playing) return { label: wt("إيقاف"), labelEn: 'Stop', action: 'pause' }
  if (state.paused) return { label: wt("استكمال"), labelEn: 'Resume', action: 'resume' }
  return { label: wt("تشغيل"), labelEn: 'Play', action: 'play' }
}

// Only a fresh start hands the player a new queue. Resuming keeps the one it already has, which is what holds
// the position inside the surah.
export function listenActionBuildsQueue(action) {
  return action === 'play'
}
