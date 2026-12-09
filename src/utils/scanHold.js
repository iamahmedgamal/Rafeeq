// A scan that lands before the person steadies the phone is not a scan they can check.
// The scanner keeps reading until the same code comes back on a frame that arrived after the one
// it was first read on, then holds it: the screen shows the digits it read and waits for a confirm
// tap or a rescan instead of racing on into the result. Nothing is looked up until that tap.
export const SCAN_STEADY_READS = 2

// A camera frame lasts 33ms at 30fps. Re-reading the same frame a millisecond later is not a second
// look, so the confirming read waits longer than a frame before it happens: two decodes of one frame
// are one look, and one look is a guess. Measured on the harness: the reads land 120ms apart or more.
export const SCAN_CONFIRM_MIN_GAP_MS = 120

// How long the loop waits before the next attempt when it has not read anything yet.
export const SCAN_DELAY_NATIVE = 120
export const SCAN_DELAY_WASM = 180
export function scanDelay({ native = false } = {}) {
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

// Two products inside the strip is not a scan to guess at: the numbers go to the screen and the
// person picks the one they meant. Picking one here would be the slip this scanner exists to avoid.
export function distinctScanCodes(codes = []) {
  const list = Array.isArray(codes) ? codes : []
  return [...new Set(list.map(code => String(code || '').trim()).filter(Boolean))]
}
