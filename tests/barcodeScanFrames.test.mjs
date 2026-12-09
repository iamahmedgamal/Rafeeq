// A scan is decided by frames, not by timers.
//
// The scanner used to re-read the same camera frame a millisecond after the first read, so its
// «two reads» gate was one look counted twice: the first frame that decoded at all became the
// scan, and with two packs inside the strip the decoder's pick won. These tests drive the real
// scanner with synthetic camera frames and pin the two rules that came out of that: the second
// read comes from a frame that arrived later, and two different barcodes are never resolved here.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { distinctScanCodes, SCAN_CONFIRM_MIN_GAP_MS, scanDelay } from '../src/utils/scanHold.js'

const root = process.cwd()
const out = path.join(os.tmpdir(), 'rafeeq-scan-frames-' + process.pid + '.mjs')
await build({ entryPoints: [path.join(root, 'src/utils/productScanner.js')], bundle: true, format: 'esm', platform: 'node', mainFields: ['module', 'main'], outfile: out, logLevel: 'silent' })
const { scanProductVideo } = await import(pathToFileURL(out).href)
const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8')

// A real EAN-13 drawn as a greyscale frame, the same generator the scanner tests use.
const L = ['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011']
const G = ['0100111','0110011','0011011','0100001','0011101','0111001','0000101','0010001','0001001','0010111']
const R = L.map(p => [...p].map(c => c === '0' ? '1' : '0').join(''))
const PARITY = ['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL']
const modules = code => {
  const d = [...code].map(Number)
  let bits = '101'
  for (let i = 0; i < 6; i++) bits += (PARITY[d[0]][i] === 'L' ? L : G)[d[i + 1]]
  bits += '01010'
  for (let i = 7; i < 13; i++) bits += R[d[i]]
  return bits + '101'
}
const W = 1600, H = 720
const draw = (code, x0, scale = 4, top = 300, bh = 40) => {
  const bits = modules(code)
  const gray = new Uint8Array(W * H).fill(235)
  for (let y = top; y < top + bh * scale && y < H; y++)
    for (let x = 0; x < bits.length * scale; x++)
      if (bits[Math.floor(x / scale)] === '1' && x0 + x < W) gray[y * W + x0 + x] = 30
  return gray
}
const merge = (...grays) => {
  const gray = new Uint8Array(W * H).fill(235)
  for (const g of grays) for (let i = 0; i < gray.length; i++) if (g[i] === 30) gray[i] = 30
  return gray
}

// The camera: a fresh frame every 33ms (30fps). `frameCallbacks` adds a presented-frame hook, and
// `never` models a WebView that has the hook but stops delivering frames.
async function scan(frames, { frameCallbacks = 0, settle = 260 } = {}) {
  const started = Date.now()
  const current = () => frames[Math.min(frames.length - 1, Math.floor((Date.now() - started) / 33))]
  let presented = 0
  const globals = {
    window: {},
    navigator: { mediaDevices: { getUserMedia: async () => ({ getVideoTracks: () => [{ getCapabilities: () => ({}), applyConstraints: async () => {} }], getTracks: () => [{ stop() {} }] }) } },
    document: {
      createElement: () => {
        let buf = null, bw = 0, bh = 0
        return {
          set width(v) { bw = v }, get width() { return bw },
          set height(v) { bh = v }, get height() { return bh },
          getContext: () => ({
            drawImage(_video, sx, sy, sw, sh) {
              const f = current()
              const rgba = new Uint8ClampedArray(sw * sh * 4)
              for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
                const sxp = Math.min(W - 1, Math.max(0, sx + x)), syp = Math.min(H - 1, Math.max(0, sy + y))
                const v = f[syp * W + sxp], i = (y * sw + x) * 4
                rgba[i] = v; rgba[i + 1] = v; rgba[i + 2] = v; rgba[i + 3] = 255
              }
              buf = rgba; bw = sw; bh = sh
            },
            getImageData() { return { data: buf, width: bw, height: bh } }
          })
        }
      }
    }
  }
  for (const [k, v] of Object.entries(globals)) Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true })
  const video = { videoWidth: W, videoHeight: H, style: {}, srcObject: null, play: async () => {} }
  if (frameCallbacks) {
    video.requestVideoFrameCallback = cb => { presented++; setTimeout(() => cb(Date.now(), { presentedFrames: presented }), 20); return presented }
    video.cancelVideoFrameCallback = () => {}
  }
  const events = []
  const t0 = Date.now()
  const controls = await scanProductVideo(video,
    code => events.push({ at: Date.now() - t0, kind: 'result', code }),
    () => {},
    {
      onCandidate: (code, reads) => events.push({ at: Date.now() - t0, kind: 'candidate', code, reads }),
      onAmbiguous: codes => events.push({ at: Date.now() - t0, kind: 'ambiguous', codes })
    })
  await new Promise(r => setTimeout(r, settle))
  controls.stop()
  return { events, presented: () => presented }
}

test('the confirming read comes from a frame that arrived after the first one', async () => {
  const { events } = await scan([draw('6221031325007', 610)])
  const reads = events.filter(e => e.kind === 'candidate')
  const landed = events.find(e => e.kind === 'result')
  assert.equal(reads.length, 2, 'the scan did not read the code twice')
  assert.equal(landed?.code, '06221031325007')
  const gap = reads[1].at - reads[0].at
  assert.ok(gap >= 33, 'the two reads are ' + gap + 'ms apart, which is one camera frame read twice')
  assert.ok(gap >= SCAN_CONFIRM_MIN_GAP_MS - 10, 'the confirming read ignored the minimum gap')
})

test('where the browser reports presented frames, the loop waits for one', async () => {
  const { events, presented } = await scan([draw('6221031325007', 610)], { frameCallbacks: 1 })
  assert.ok(presented() >= 1, 'the scanner never asked for a presented frame')
  assert.equal(events.find(e => e.kind === 'result')?.code, '06221031325007')
})

test('a presented-frame hook that never fires does not hang the scan', async () => {
  const started = Date.now()
  const video = { videoWidth: W, videoHeight: H, style: {}, srcObject: null, play: async () => {}, requestVideoFrameCallback: () => 1 }
  const { waitForFreshFrame } = await import(pathToFileURL(out).href)
  await waitForFreshFrame(video)
  const waited = Date.now() - started
  assert.ok(waited >= SCAN_CONFIRM_MIN_GAP_MS - 10, 'the gap timer did not hold the loop for a frame: ' + waited + 'ms')
  assert.ok(waited <= SCAN_CONFIRM_MIN_GAP_MS * 3, 'the scan waited on a frame that never came: ' + waited + 'ms')
})

test('two different barcodes in the strip are handed over, never picked', async () => {
  const { events } = await scan([merge(draw('6221031325007', 350), draw('6223000758564', 850))])
  const ambiguous = events.find(e => e.kind === 'ambiguous')
  assert.ok(ambiguous, 'the scanner resolved a frame with two products in it')
  assert.deepEqual([...ambiguous.codes].sort(), ['06221031325007', '06223000758564'])
  assert.equal(events.find(e => e.kind === 'result'), undefined, 'it looked a product up anyway')
})

test('one barcode in the strip is never called ambiguous', async () => {
  const { events } = await scan([draw('6223000758564', 610)])
  assert.equal(events.find(e => e.kind === 'ambiguous'), undefined)
  assert.equal(events.find(e => e.kind === 'result')?.code, '06223000758564')
})

test('the loop has no zero-delay chase left, and the gap outlasts a camera frame', () => {
  assert.ok(SCAN_CONFIRM_MIN_GAP_MS > 33)
  const scanner = read('src/utils/productScanner.js')
  assert.match(scanner, /await waitForFreshFrame\(video\)/)
  assert.doesNotMatch(scanner, /chasing/)
  assert.equal(scanDelay({ native: true }), 120)
  assert.equal(scanDelay({ native: false }), 180)
  const hold = read('src/utils/scanHold.js')
  assert.doesNotMatch(hold, /SCAN_DELAY_CHASING/)
})

test('the same code twice is one code, and an empty read is no code', () => {
  assert.deepEqual(distinctScanCodes(['6223000758564', '6223000758564']), ['6223000758564'])
  assert.deepEqual(distinctScanCodes(['', null, undefined]), [])
  assert.deepEqual(distinctScanCodes([' 6223000758564 ']), ['6223000758564'])
  assert.deepEqual(distinctScanCodes(['6223000758564', '6221031325007']).length, 2)
})

test('the scan screen shows both numbers and waits for a pick', () => {
  const dir = read('src/components/ProductsDirectory.jsx')
  assert.match(dir, /onAmbiguous:codes=>\{[^}]*setScanChoices\(codes\)/)
  assert.match(dir, /\{scanChoices&&<div/)
  assert.match(dir, /scanChoices\.map\(code=><button[^>]*onClick=\{\(\)=>acceptScan\(code\)\}/)
  assert.match(dir, /products-scan-ambiguous-title/)
  assert.match(dir, /products-scan-ambiguous-help/)
})

test('the card makes no claim about how many times the code was read', () => {
  const ui = read('src/utils/uiText.js')
  assert.doesNotMatch(ui, /اتقرا مرتين ورا بعض/)
  assert.doesNotMatch(ui, /products-scan-hold-once/)
  assert.doesNotMatch(ui, /products-scan-hold-twice/)
  assert.match(ui, /'products-scan-hold-check'/)
  const dir = read('src/components/ProductsDirectory.jsx')
  assert.match(dir, /products-scan-hold-check/)
  assert.doesNotMatch(dir, /scanHold\.reads>/)
})
