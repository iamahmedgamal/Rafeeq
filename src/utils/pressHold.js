// A press that becomes a hold, as its own object so the timing can be tested without a browser.
//
// The timer has to die when the finger lifts or the gesture is cancelled. Without that, every press that
// outlasted the threshold turned the home grid into arrange mode on its own, and a quick tap left the timer
// armed so its haptic landed after the card was already gone. The threshold is Android's long press, so a
// tap is never mistaken for one.
export const HOLD_MS = 500

export function createHoldTimer(ms = HOLD_MS) {
  let timer = null
  return {
    start(fn) {
      if (timer) clearTimeout(timer)
      timer = setTimeout(() => { timer = null; fn() }, ms)
    },
    stop() {
      if (timer) { clearTimeout(timer); timer = null }
    },
    get pending() { return timer !== null }
  }
}
