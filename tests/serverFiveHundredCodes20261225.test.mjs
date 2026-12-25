// 25 December 2026 (Ahmed): the class of defect found in product_suggest - an endpoint that answers a silent 500 or
// swallows a failure. A 5xx with no `code` is the server telling the screen "something went wrong" and nothing more:
// the client has no code to translate, so an English screen shows a generic line and the person cannot tell a refusal
// from a broken dependency. This guard reads the response objects of api/ and server/ and fails when a file grows a
// new 5xx that carries no code.
//
// It is a ratchet, not a clean sweep: docs/data/server-5xx-allowlist.json holds the count measured on 25 Dec 2026 for
// each file that still has such a response, and the list may only shrink. Converting a response means adding a `code`
// (with a serverErrorText entry) and lowering that file's number; a number left too high fails as well.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { Parser } from 'acorn'

const root = new URL('../', import.meta.url).pathname
const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8')
const allow = JSON.parse(read('docs/data/server-5xx-allowlist.json'))
const SERVER_5XX = /^50[023]$/

function files(dir) {
  return fs.readdirSync(path.join(root, dir))
    .filter(f => f.endsWith('.js'))
    .map(f => dir + '/' + f)
}

// Every `res.status(5xx).json({...})` whose object literal has no `code` key.
function uncoded(src) {
  const ast = Parser.parse(src, { ecmaVersion: 'latest', sourceType: 'module', locations: true })
  const out = []
  const walk = n => {
    if (!n || typeof n !== 'object') return
    if (Array.isArray(n)) return n.forEach(walk)
    if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && n.callee.property.name === 'json') {
      const st = n.callee.object
      if (st && st.type === 'CallExpression' && st.callee.property?.name === 'status' && st.arguments[0]?.type === 'Literal') {
        const status = String(st.arguments[0].value)
        if (SERVER_5XX.test(status)) {
          const arg = n.arguments[0]
          const coded = arg?.type === 'ObjectExpression'
            ? arg.properties.some(p => (p.key?.name ?? p.key?.value) === 'code')
            : arg ? src.slice(arg.start, arg.end).includes('code') : false
          if (!coded) out.push({ line: n.loc.start.line, status })
        }
      }
    }
    for (const k in n) if (k !== 'loc') walk(n[k])
  }
  walk(ast)
  return out
}

test('a 5xx answer carries a code the screen can translate', () => {
  const found = {}
  for (const f of [...files('api'), ...files('server')]) {
    const hits = uncoded(fs.readFileSync(path.join(root, f), 'utf8'))
    if (hits.length) found[f] = hits.length
  }
  const grown = Object.entries(found).filter(([f, n]) => n > (allow[f] || 0))
  assert.deepEqual(grown, [], 'a 5xx without a code was added: ' +
    grown.map(([f, n]) => `${f} ${n} (allowed ${allow[f] || 0}) at line ${uncoded(fs.readFileSync(path.join(root, f), 'utf8')).map(h => h.line).join(',')}`).join(' | '))
  const stale = Object.entries(allow).filter(([f, n]) => !f.startsWith('__') && (found[f] || 0) < n)
  assert.deepEqual(stale, [], 'fewer uncoded 5xx than the allowlist says; lower the number: ' +
    stale.map(([f, n]) => `${f} ${n} -> ${found[f] || 0}`).join(', '))
})

test('the allowlist covers every file that still has one', () => {
  assert.equal(allow.__measured_on, '2026-12-25')
  const total = Object.entries(allow).filter(([k]) => !k.startsWith('__')).reduce((a, [, n]) => a + n, 0)
  assert.ok(total > 0 && total < 200, 'the ratchet total looks wrong: ' + total)
})
