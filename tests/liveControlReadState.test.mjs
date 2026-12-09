// A render test, not a text test: the row is the real component the limits table renders, so what it asserts is what
// a person sees. An unread limit must not look like a limit nobody set, and neither may print a number.
import test from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

const result = await build({
  entryPoints: ['src/admin/LiveLimitRow.jsx'], bundle: true, platform: 'node', format: 'esm', write: false,
  external: ['react', 'react-dom'], jsx: 'automatic', loader: { '.css': 'empty' },
  banner: { js: `import { createRequire as __createRequire } from 'node:module';const require = __createRequire(${JSON.stringify(import.meta.url)});` }
})
const source = result.outputFiles[0].text.replace(/from "(react(?:\/jsx-runtime)?)"/g, (_, name) => 'from ' + JSON.stringify(import.meta.resolve(name)))
const { default: LiveLimitRow } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'))

const row = ({ readState, live, draftValue }) => renderToStaticMarkup(React.createElement('table', null,
  React.createElement('tbody', null, React.createElement(LiveLimitRow, {
    label: 'مستندات Free', live, draftValue, min: 0, max: 100, readState, onChange: () => {}
  }))))

test('a limit that was never read says so and shows no field', () => {
  const markup = row({ readState: 'loading', live: null, draftValue: 0 })
  assert.match(markup, /لسه ما اتقرأش/, 'the unread row does not name its state')
  assert.doesNotMatch(markup, /<input/, 'an unread limit still rendered an editable field')
  assert.doesNotMatch(markup, /فاضي فعلًا/, 'an unread limit is presented as an empty one')
})

test('a failed read is a different sentence from a pending one', () => {
  const markup = row({ readState: 'failed', live: null, draftValue: 0 })
  assert.match(markup, /فشلت القراءة/)
  assert.doesNotMatch(markup, /لسه ما اتقرأش/)
  assert.doesNotMatch(markup, /<input/)
})

test('a read limit of zero prints zero, and the field is there', () => {
  const markup = row({ readState: 'ready', live: 0, draftValue: 0 })
  assert.match(markup, />0</, 'a real zero was not printed')
  assert.match(markup, /<input/, 'a read limit lost its field')
  assert.doesNotMatch(markup, /لسه ما اتقرأش|فشلت القراءة/)
  assert.doesNotMatch(markup, /فاضي فعلًا/)
})

test('a read limit nobody ever set says empty, not zero', () => {
  const markup = row({ readState: 'ready', live: null, draftValue: 0 })
  assert.match(markup, /فاضي فعلًا/)
  assert.match(markup, /<input/)
  assert.doesNotMatch(markup, />0</)
})
