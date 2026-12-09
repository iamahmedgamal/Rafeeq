// Two writes that vanish quietly, and neither one has a user to complain.
//
// The audit line is the only record that an admin action happened; the download click is the only record that someone
// took the app. Both were fire-and-forget: Firestore here is local-first, so the write resolved as soon as it was
// queued on the device, and the empty catch made sure nobody ever heard about the ones that never landed.
//
// The audit line is now read back from the server and answers true or false. The click keeps its «once» mark only
// while the server has the row, so a click whose write failed is retried by the next click instead of being lost.

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { downloadOnce, forgetDownloadClick } from '../src/utils/eventMeta.js'

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')

const storage = () => {
  const map = new Map()
  return { getItem: k => (map.has(k) ? map.get(k) : null), setItem: (k, v) => map.set(k, String(v)), removeItem: k => map.delete(k) }
}

test('a released click mark lets the next click try again', () => {
  const ls = storage()
  assert.equal(downloadOnce(ls, '2.10.58'), true, 'the first click counts')
  assert.equal(downloadOnce(ls, '2.10.58'), false, 'a second click is the same intent, not a second download')
  forgetDownloadClick(ls, '2.10.58')
  assert.equal(downloadOnce(ls, '2.10.58'), true, 'after a write that never landed, the click is not lost for good')
})

test('the audit line answers whether the server has it, and swallows nothing', () => {
  const src = read('../src/audit.js')
  assert.match(src, /getDocFromServer/, 'the row is read back from the server, not from the local queue')
  assert.equal(/\.catch\(\(\)\s*=>\s*\{\s*\}\)/.test(src), false, 'no empty catch around the audit write')
  assert.match(src, /export const audit=async/, 'the answer is a promise the caller can check')
  assert.match(src, /return true/, 'true only when the row is there')
  assert.match(src, /return false/, 'and false when it is not')
})

test('the download click is counted only after the server has the row', () => {
  const src = read('../src/site/SiteLanding.jsx')
  const fn = src.match(/export function logDownloadClick[\s\S]*?\n\}/)[0]
  assert.match(fn, /getDocFromServer/, 'the row is read back')
  assert.match(fn, /forgetDownloadClick/, 'and a row the server does not have releases the once mark')
  // The pinned shapes other guards rely on: one document id per account per version, one payload.
  assert.match(fn, /setDoc\(doc\(db, 'events', eventDocId\(uid, `landing_download:\$\{v\}`\)\)/)
  assert.match(fn, /\{ p: `landing_download:\$\{v\}`, ts: serverTimestamp\(\), u: uid, \.\.\.meta, v \}/)
  assert.equal(/\.catch\(\(\)\s*=>\s*\{\s*\}\)/.test(fn), false, 'no empty catch left on the write')
})

test('the caller still opens the install help on the same click', () => {
  const src = read('../src/site/SiteLanding.jsx')
  assert.match(src, /logDownloadClick\(androidRelease\?\.version\); setInstallHelp\(true\)/)
})
