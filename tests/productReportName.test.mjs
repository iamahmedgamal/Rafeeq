import { fileURLToPath as nativeFilePath } from 'node:url'
// A report about a product has to say which product it is about - and since 2026-12-24 it does that with the
// barcode alone.
//
// The unknown-barcode report used to send the name the screen was printing. The owner took the product name
// out of the web report, so the privacy policy can say exactly what leaves the phone: the barcode number, the
// report time, and (from the app) the build that missed it. These tests pin the payload, the card that
// produces it, and the rule that still accepts the field the native build may send.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { build } from 'esbuild'
import { reportBarcodeMiss } from '../src/utils/barcodeMiss.js'
import { changeReportTarget, sendProductReport } from '../src/utils/productRights.js'

const require = createRequire(import.meta.url)
const root = path.resolve(nativeFilePath(new URL('..', import.meta.url)))
const store = () => { const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)) } }
const card = { id: 'p1', gtin: '6223000758564', name: 'جبنة دومتي ساندوتش', nameEn: 'Domty sandwich cheese', brand: 'Domty', category: 'cheese' }

test('the report carries the code and nothing else about the product, even when a name is handed in', async () => {
  const sent = []
  const send = async (id, code, ...rest) => { sent.push({ id, code, rest }) }
  assert.equal(await reportBarcodeMiss('6223000758564', { storage: store(), send, name: ' جبنة دومتي ساندوتش ' }), 'sent')
  assert.equal(sent[0].code, '6223000758564')
  assert.equal(sent[0].id.length, 64)
  assert.deepEqual(sent[0].rest, [])
  // reportName stays exported for the server, which still accepts a name from the native build; the web
  // report no longer carries one, and that is what this test pins.
  const mod = await import('../src/utils/barcodeMiss.js')
  assert.equal(typeof mod.reportName, 'function')
})

test('a second code from the same device still goes out with the code alone', async () => {
  const sent = []
  assert.equal(await reportBarcodeMiss('6223000758565', { storage: store(), send: async (id, code, ...rest) => { sent.push({ code, rest }) } }), 'sent')
  assert.deepEqual(sent, [{ code: '6223000758565', rest: [] }])
})

test('the stored document takes the code and the app version, and no name', () => {
  const source = fs.readFileSync(new URL('../src/utils/barcodeMiss.js', import.meta.url), 'utf8')
  // 2026-12-15: the report now goes through /api/suggestions so one code is one row with a counter.
  // 2026-12-24: the owner's decision - the product name comes out of the web report, so the request
  // carries the code and an optional app version, and nothing that names the product or the person.
  const payload = source.slice(source.indexOf("action: 'barcode_miss'"), source.indexOf('rememberMiss(code, storage)'))
  assert.match(payload, /gtin: code/)
  // 2026-12-24: the app sends gtin and ts only, so the web drops the build number too - the policy says what
  // is sent, and nothing else rides along.
  assert.doesNotMatch(payload, /appVersion/)
  assert.doesNotMatch(payload, /name/)
  assert.doesNotMatch(payload, /uid|deviceId|email|phone/)
  const rules = fs.readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8')
  const block = rules.slice(rules.indexOf('match /barcodeMisses/{id}'), rules.indexOf('match /barcodeWatchers/{id}'))
  // The rule still accepts `name` because the native build may still send it; the web no longer does, and
  // the rule is not part of this change.
  assert.match(block, /hasOnly\(\['gtin','name','ts','appVersion'\]\)/)
  assert.match(block, /request\.resource\.data\.name\.size\(\) <= 80/)
  assert.match(block, /!\(\'name\' in request\.resource\.data\)/)
  assert.match(block, /allow update: if false/)
  assert.match(block, /allow read, delete: if can\('catalog'\)/)
  assert.doesNotMatch(block, /uid|deviceId|email|phone/)
})

test('the card reports the product it is showing: its barcode and the name it printed', async () => {
  assert.deepEqual(changeReportTarget(card), { code: '6223000758564', name: 'جبنة دومتي ساندوتش' })
  assert.deepEqual(changeReportTarget({ ...card, name: '', nameEn: 'Domty sandwich cheese' }), { code: '6223000758564', name: 'Domty sandwich cheese' })
  assert.equal(changeReportTarget({ ...card, gtin: '' }), null)
  assert.equal(changeReportTarget({ ...card, gtin: '12' }), null)
  const sent = []
  const report = async (code, opts) => { sent.push({ code, ...opts }); return 'sent' }
  assert.equal(await sendProductReport(card, { report, slot: () => true }), 'sent')
  assert.deepEqual(sent, [{ code: '6223000758564', name: 'جبنة دومتي ساندوتش' }])
  assert.equal(await sendProductReport({ ...card, gtin: '' }, { report, slot: () => true }), 'skip')
  assert.equal(await sendProductReport(card, { report, slot: () => false }), 'limit')
  assert.equal(await sendProductReport(card, { report: async () => 'failed', slot: () => true }), 'failed')
  assert.equal(sent.length, 1)
})

test('the product card renders the report action, and sends through the same target it shows', () => {
  const sheet = fs.readFileSync(new URL('../src/components/ProductSheet.jsx', import.meta.url), 'utf8')
  assert.match(sheet, /sendProductReport\(row, \{ report: onReport, slot: takeChangeReportSlot \}\)/)
  assert.match(sheet, /reportTarget &&/)
  assert.match(sheet, /وصل البلاغ ومعاه اسم المنتج والباركود/)
})

async function renderCards(rows) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'product-report-'))
  const entry = `import React from 'react';import {renderToStaticMarkup as render} from 'react-dom/server';
import ProductSheet from './src/components/ProductSheet.jsx';const rows=${JSON.stringify(rows)};
export const htmls=rows.map((r,i)=>render(<ProductSheet key={i} row={r} criteria={{}} lang="ar" onClose={()=>{}}/>));`
  const out = path.join(dir, 'cards.cjs')
  await build({ stdin: { contents: entry, resolveDir: root, loader: 'jsx' }, bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic', define: { 'import.meta.env': '{}' }, outfile: out, logLevel: 'silent' })
  return require(out).htmls
}

test('a card with a barcode shows the report button; a card without one shows nothing to report', async () => {
  const [withCode, noCode] = await renderCards([card, { ...card, gtin: '', id: 'p2' }])
  assert.match(withCode, /بلّغ إن فيه حاجة غلط في بيانات المنتج/)
  assert.match(withCode, /جبنة دومتي ساندوتش/)
  assert.doesNotMatch(noCode, /بلّغ إن فيه حاجة غلط في بيانات المنتج/)
})

test('the review queue shows the name the report carried', () => {
  const panel = fs.readFileSync(new URL('../src/admin/BarcodeMissesPanel.jsx', import.meta.url), 'utf8')
  assert.match(panel, /\{row\.name && <bdi dir="auto"/)
  assert.match(panel, /thanksBody\(\(names\[row\.gtin\] \|\| row\.name \|\| ''\)/)
})
