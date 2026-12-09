// A scan that lands before the person steadies the phone is not a scan they can check.
// The scanner keeps reading until the same code comes back twice, then holds it: the screen
// shows the digits it read and waits for a confirm tap or a rescan instead of racing on into
// the result. Nothing is looked up until that tap.
export const SCAN_STEADY_READS = 2

// How long the loop waits before the next attempt. A code that already came back once is chased with
// no wait at all: that second read is the one a barcode passing quickly takes away, so the loop spends
// its time on it instead of on the pause it keeps between ordinary attempts.
export const SCAN_DELAY_CHASING = 0
export const SCAN_DELAY_NATIVE = 120
export const SCAN_DELAY_WASM = 180
export function scanDelay({ native = false, chasing = false } = {}) {
  if (chasing) return SCAN_DELAY_CHASING
  return native ? SCAN_DELAY_NATIVE : SCAN_DELAY_WASM
}

// One decoded frame in, the held code out. A different code replaces the held one and starts
// the count again, so a misread never rides in on the back of an earlier one.
export function nextScanHold(hold, code, { required = SCAN_STEADY_READS } = {}) {
  const value = String(code || '').trim()
  if (!value) return hold || null
  const reads = hold && hold.code === value ? hold.reads + 1 : 1
  return { code: value, reads, steady: reads >= Math.max(1, required) }
}
