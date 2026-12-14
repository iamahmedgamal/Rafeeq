import { fileURLToPath as nativeFilePath } from 'node:url'
import test from 'node:test'
import assert from 'node:assert/strict'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'

// The scanner imports zxing's browser (ESM) build, so bundle it the way the app does before running it in Node.
const out = path.join(os.tmpdir(), 'rafeeq-scanner-' + process.pid + '.mjs')
await build({ entryPoints: [nativeFilePath(new URL('../src/utils/productScanner.js', import.meta.url)), ], bundle: true, format: 'esm', platform: 'node', mainFields: ['module', 'main'], outfile: out, logLevel: 'silent' })
const { decodeGrayFrame } = await import(pathToFileURL(out).href)

// Renders a real EAN-13 bar pattern as a greyscale camera-like frame with margins, then decodes it.
const L = ['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011']
const G = ['0100111','0110011','0011011','0100001','0011101','0111001','0000101','0010001','0001001','0010111']
const R = L.map(p => [...p].map(c => c === '0' ? '1' : '0').join(''))
const PARITY = ['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL']
function modules(code) {
  const d = [...code].map(Number)
  let bits = '101'
  for (let i = 0; i < 6; i++) bits += (PARITY[d[0]][i] === 'L' ? L : G)[d[i + 1]]
  bits += '01010'
  for (let i = 7; i < 13; i++) bits += R[d[i]]
  return bits + '101'
}
function frame(code, scale, margin) {
  const bits = modules(code), bh = 40
  const W = (bits.length * scale) + margin * 2, H = bh * scale + margin * 2
  const gray = new Uint8Array(W * H).fill(235)
  for (let y = 0; y < bh * scale; y++) for (let x = 0; x < bits.length * scale; x++)
    if (bits[Math.floor(x / scale)] === '1') gray[(y + margin) * W + x + margin] = 30
  return { W, H, gray }
}

test('a real EAN-13 frame decodes to the 14-digit product code', () => {
  const { W, H, gray } = frame('6221031325007', 3, 40)
  assert.equal(decodeGrayFrame(W, H, gray), '06221031325007')
})

test('a barcode that fills little of the frame still decodes', () => {
  const { W, H, gray } = frame('6221031325007', 2, 150)
  assert.equal(decodeGrayFrame(W, H, gray), '06221031325007')
})

test('an unreadable or blank frame returns an empty code and does not throw', () => {
  assert.equal(decodeGrayFrame(200, 100, new Uint8Array(200 * 100).fill(128)), '')
})
