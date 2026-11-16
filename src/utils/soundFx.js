const MUTE_KEY = 'rfq_sound_muted'

export function isSoundMuted() {
  try { return localStorage.getItem(MUTE_KEY) === '1' } catch { return false }
}

export function setSoundMuted(muted) {
  try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0') } catch {}
}

function playTone(freqs = [523, 659], duration = 0.08) {
  if (isSoundMuted()) return
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return
    const ctx = new Ctx()
    let start = ctx.currentTime
    for (const f of freqs) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(f, start)
      gain.gain.setValueAtTime(0.06, start)
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(start)
      osc.stop(start + duration)
      start += duration * 0.85
    }
    setTimeout(() => { try { ctx.close() } catch {} }, 400)
  } catch {}
}

export const playPostSound = () => playTone([523.25, 659.25, 783.99], 0.08)
export const playReplySound = () => playTone([587.33, 783.99], 0.07)
export const playLikeSound = () => playTone([659.25], 0.06)
export const playNotificationChime = () => playTone([523.25, 659.25, 1046.5], 0.11)
