// 17 December 2026 (Ahmed's ruling): no server error message reaches a screen as raw text. The server answers with a
// code (service_unavailable, request_not_found, ...), the client translates the code, and an Arabic server string is a
// fallback for the Arabic interface only. The Account deletion screen showed
// «Deletion queue not read: الخدمة غير متاحة على هذا الخادم» in an English interface, and the count that missed it was
// measured on the success state.
//
// This guard fails when a NEW raw message appears, on either side: a prose string in api/, or a caught error's message
// reaching a setter in src/. Converting a site means deleting its entry from docs/data/server-error-allowlist.json, and
// a stale entry fails too, so the list only shrinks.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8')
const allow = JSON.parse(read('docs/data/server-error-allowlist.json'))
const CODE = /^[a-z][a-z0-9_]*$/

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) { if (!['node_modules', '.git', 'dist'].includes(e.name)) walk(p, out) }
    else if (/\.(js|jsx)$/.test(e.name)) out.push(p)
  }
  return out
}
const root = new URL('../', import.meta.url).pathname

test('the server answers with codes, not prose', () => {
  const found = new Map()
  for (const f of walk(path.join(root, 'api'))) {
    const src = fs.readFileSync(f, 'utf8')
    for (const m of src.matchAll(/error:\s*'([^']*)'/g)) {
      if (CODE.test(m[1])) continue
      const line = src.slice(0, m.index).split('\n').length
      found.set(m[1], [...(found.get(m[1]) || []), path.relative(root, f) + ':' + line])
    }
  }
  const added = [...found.keys()].filter(k => !(k in allow.api_prose))
  assert.deepEqual(added, [], 'new raw error text in api/: ' + added.map(k => `"${k}" at ${found.get(k)[0]}`).join(', '))
  const stale = Object.keys(allow.api_prose).filter(k => !found.has(k))
  assert.deepEqual(stale, [], 'allowlisted error text no longer exists; remove it from docs/data/server-error-allowlist.json: ' + stale.slice(0, 5).join(' | '))
})

test('a caught error message does not reach a screen untranslated', () => {
  const CLIENT = /\bset[A-Z][A-Za-z]*\([^)]*\.message\b/g
  const found = {}
  for (const f of walk(path.join(root, 'src'))) {
    const n = (fs.readFileSync(f, 'utf8').match(CLIENT) || []).length
    if (n) found[path.relative(root, f)] = n
  }
  const added = Object.entries(found).filter(([f, n]) => n > (allow.client_message_sites[f] || 0))
  assert.deepEqual(added, [], 'new place that shows a caught error message: ' + JSON.stringify(added))
  const stale = Object.entries(allow.client_message_sites).filter(([f, n]) => (found[f] || 0) < n)
  assert.deepEqual(stale, [], 'fewer sites than allowlisted; lower the numbers in docs/data/server-error-allowlist.json: ' + JSON.stringify(stale))
})
