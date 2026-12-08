import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { transformSync } from 'esbuild'

// vite.config.js is loaded by esbuild before any build. A duplicate import or a syntax error there
// stops every build, and none of the other tests load the file. This parses it the same way.
test('vite.config.js parses with esbuild, with no duplicate declarations', () => {
  const source = readFileSync(new URL('../vite.config.js', import.meta.url), 'utf8')
  assert.doesNotThrow(() => transformSync(source, { format: 'esm', loader: 'js', logLevel: 'silent' }))
})
