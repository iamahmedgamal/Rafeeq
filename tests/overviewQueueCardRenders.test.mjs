// A render test, not a text test: the card is built from the real decision function and the real Stat component,
// so what it asserts is what a person sees. One section read out of six must render as the unread shape, and the
// number 0 must not appear anywhere in it.
import test from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { queueCardState } from '../src/admin/queueCardState.js'

// lucide-react ships CommonJS and asks for react at runtime, so a require shim is what lets the bundled component
// load inside a data: URL module.
const result = await build({
  entryPoints: ['src/admin/ui.jsx'], bundle: true, platform: 'node', format: 'esm', write: false,
  external: ['react', 'react-dom'], jsx: 'automatic', loader: { '.css': 'empty' },
  // A data: URL module cannot create a require from its own URL, so the shim is built from this file's URL.
  banner: { js: `import { createRequire as __createRequire } from 'node:module';const require = __createRequire(${JSON.stringify(import.meta.url)});` }
})
const source = result.outputFiles[0].text.replace(/from "(react(?:\/jsx-runtime)?)"/g, (_, name) => 'from ' + JSON.stringify(import.meta.resolve(name)))
const { Stat } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'))
const card = state => renderToStaticMarkup(React.createElement(Stat, { label: 'أقسام فيها شغل مستني', value: typeof state.value === 'number' ? String(state.value) : state.value, foot: state.foot || undefined }))

test('one section read of six renders the unread shape, never a zero', () => {
  const markup = card(queueCardState({ queueTotal: 6, measured: 1, needs: 0 }))
  assert.match(markup, /لسه ما اتحمّلش/, 'the partly read card is not marked as unread')
  assert.match(markup, /اتراجع 1 من 6 أقسام، والباقي لسه ما اتقرأش/)
  assert.doesNotMatch(markup, />0</, 'a zero is printed for a number that was never read')
})

test('six of six read prints the real count and how much was read', () => {
  const markup = card(queueCardState({ queueTotal: 6, measured: 6, needs: 3 }))
  assert.match(markup, />3</)
  assert.match(markup, /اتراجع 6 من 6 أقسام/)
  assert.doesNotMatch(markup, /لسه ما اتحمّلش/)
})

test('nothing read yet is a named state with no line under it', () => {
  const markup = card(queueCardState({ queueTotal: 6, measured: 0, needs: 0 }))
  assert.match(markup, /لسه ما اتقرأش/)
  assert.doesNotMatch(markup, /اتراجع/)
})
