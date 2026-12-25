// 25 December 2026 (Ahmed): the dashboard's confirmations used window.confirm in 72 places while 35 files used the
// styled ConfirmModal. window.confirm's sentence is translated, but its buttons are drawn by the browser - an Arabic
// browser around an English dashboard shows «موافق / إلغاء» beside an English question. This guard holds the promise
// contract of the replacement and a ratchet on the sites still to convert, so the count only goes down.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { confirmAction, registerConfirmHost } from '../src/admin/confirmHost.js'

const root = new URL('../', import.meta.url).pathname
const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8')
const allow = JSON.parse(read('docs/data/window-confirm-allowlist.json'))

test('the confirm resolves true only when the person confirmed', async () => {
  const answers = [true, false]
  const off = registerConfirmHost(() => Promise.resolve(answers.shift()))
  assert.equal(await confirmAction({ message: 'Delete?' }), true)
  assert.equal(await confirmAction({ message: 'Delete?' }), false)
  off()
})

test('a string is accepted as the message, the way window.confirm took one', async () => {
  let seen = null
  const off = registerConfirmHost(options => { seen = options; return Promise.resolve(false) })
  await confirmAction('Are you sure?')
  assert.equal(seen.message, 'Are you sure?')
  off()
})

test('without a host it asks the browser rather than skipping the question', async () => {
  const original = globalThis.window
  globalThis.window = { confirm: () => true }
  assert.equal(await confirmAction({ message: 'x' }), true)
  globalThis.window = { confirm: () => false }
  assert.equal(await confirmAction({ message: 'x' }), false)
  globalThis.window = original
})

test('the admin shell mounts the host once, so every screen shares it', () => {
  const src = read('src/Admin.jsx')
  assert.match(src, /<ConfirmActionHost lang=\{lang\}\/>/, 'the shell must mount the host')
  assert.match(src, /import \{ ConfirmActionHost \} from '\.\/admin\/confirmAction'/)
})

test('the converted screens no longer call window.confirm', () => {
  for (const f of ['src/admin/AdminOwnerGrants.jsx', 'src/admin/AdminDeletionQueue.jsx', 'src/admin/AdminSuggestions.jsx',
    'src/admin/AdminAudio.jsx', 'src/admin/AdminGrowth.jsx']) {
    const src = read(f)
    assert.ok(!/window\.confirm\s*\(/.test(src), f + ' still calls window.confirm')
    assert.match(src, /confirmAction\(\{message: /, f + ' must use confirmAction')
  }
})

test('every await on confirmAction is awaited, never a bare truthy promise', () => {
  for (const f of ['src/admin/AdminOwnerGrants.jsx', 'src/admin/AdminDeletionQueue.jsx', 'src/admin/AdminSuggestions.jsx',
    'src/admin/AdminAudio.jsx', 'src/admin/AdminGrowth.jsx', 'src/admin/AdminAppContent.jsx']) {
    const src = read(f)
    for (const m of src.matchAll(/(!?)\s*confirmAction\(/g)) {
      const before = src.slice(Math.max(0, m.index - 8), m.index)
      assert.match(before, /await\s*\(?$/, `${f}: a confirmAction call is not awaited near "${src.slice(m.index - 40, m.index + 20)}"`)
    }
  }
})

// A local `abandon` guard that became async must be awaited everywhere: a bare call is a truthy Promise, which
// would skip the question entirely - the one failure mode this migration could introduce.
test('an async abandon guard is awaited at every call site', () => {
  const files = ['src/admin/AdminCatalogImport.jsx', 'src/admin/AdminProfileAssets.jsx', 'src/admin/AdminLiveSettings.jsx',
    'src/admin/AdminTransitRecords.jsx', 'src/admin/AdminProducts.jsx']
  for (const f of files) {
    const src = read(f)
    if (!/const abandon=async/.test(src)) continue
    for (const m of src.matchAll(/(?<!await )abandon\(\)/g)) {
      const before = src.slice(Math.max(0, m.index - 12), m.index)
      assert.match(before, /await\s*\(?$|const abandon/, `${f}: abandon() is not awaited near "${src.slice(m.index - 40, m.index + 20)}"`)
    }
  }
})

// A site kept on window.confirm has to say why, in the file that holds the number. An exception nobody wrote down is
// how a migration quietly stops halfway.
test('every exception is written down with its reason, and the number still matches', () => {
  for (const [f, reason] of Object.entries(allow.__exceptions || {})) {
    assert.ok(typeof reason === 'string' && reason.length > 40, f + ': the exception has no reason worth reading')
    const n = (read(f).match(/window\.confirm\s*\(/g) || []).length
    assert.equal(allow[f], n, f + ': the allowlist says ' + allow[f] + ', the file has ' + n)
  }
})

test('the ratchet only shrinks', () => {
  const found = {}
  const walk = dir => {
    for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const rel = dir + '/' + e.name
      if (e.isDirectory()) walk(rel)
      else if (/\.jsx?$/.test(e.name)) {
        const n = (fs.readFileSync(path.join(root, rel), 'utf8').match(/window\.confirm\s*\(/g) || []).length
        if (n) found[rel] = n
      }
    }
  }
  walk('src')
  const grown = Object.entries(found).filter(([f, n]) => n > (allow[f] || 0))
  assert.deepEqual(grown, [], 'a window.confirm came back: ' + JSON.stringify(grown))
  const stale = Object.entries(allow).filter(([f, n]) => !f.startsWith('__') && (found[f] || 0) < n)
  assert.deepEqual(stale, [], 'fewer than the allowlist says; lower the number: ' + JSON.stringify(stale))
})
