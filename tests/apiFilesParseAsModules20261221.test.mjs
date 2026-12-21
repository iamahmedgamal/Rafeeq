// Every file under api/ is parsed the way the deploy parses it (owner, 21 Dec 2026).
//
// A brace went missing in api/ai.js when a block was replaced. `node --check api/ai.js` said the file was fine, because
// node parsed it as CommonJS and never reached the top-level `import`s; esbuild, which the Pages build uses, refused it:
// «Unexpected "catch"» at api/ai.js:456. Four deployments produced no deployment at all and the panel stayed on an older
// commit for an hour. Parsing each file as a module is the check that would have caught it before the push.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, copyFileSync, mkdtempSync, rmSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const apiDir = fileURLToPath(new URL('../api/', import.meta.url))

test('every api file parses as an ES module', () => {
  const dir = mkdtempSync(join(tmpdir(), 'rafeeq-api-'))
  const failures = []
  try {
    for (const name of readdirSync(apiDir).filter(n => n.endsWith('.js'))) {
      const copy = join(dir, name.replace(/\.js$/, '.mjs'))
      copyFileSync(join(apiDir, name), copy)
      try {
        execFileSync(process.execPath, ['--check', copy], { stdio: 'pipe' })
      } catch (error) {
        const message = String((error.stderr || error.message || '')).split('\n').filter(Boolean).slice(0, 3).join(' · ')
        failures.push(`${name}: ${message}`)
      }
    }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
  assert.deepEqual(failures, [], 'these api files do not parse as modules, so the Pages build will fail on them')
})
