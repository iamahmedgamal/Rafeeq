// Every named import in scripts/ has to name something the target module actually exports.
//
// 26 December 2026: refresh-transport-prices.mjs imported assetsOf and assetsTarget from readPlan.mjs, where both were
// plain functions with no `export`. The daily bus read died at module load with SyntaxError before it touched the
// network, and nothing noticed for a day: CI was green because no test ever loaded that script, and a failed run only
// says "Process completed with exit code 1" at the step that never started.
//
// The check is static on the importing side and real on the target side: the importer is parsed, never executed (an
// entry script starts a read when it runs), and the target module is imported so its exports are the runtime's answer
// rather than a regex over its source.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import path from 'node:path'

const SCRIPTS = 'scripts'
const IMPORT = /import\s*\{([^}]+)\}\s*from\s*'(\.\/[^']+)'/g

test('every named import in scripts/ names an export the target module has', async () => {
  const problems = []
  const files = readdirSync(SCRIPTS).filter(name => name.endsWith('.mjs'))
  for (const file of files) {
    const source = readFileSync(path.join(SCRIPTS, file), 'utf8')
    for (const match of source.matchAll(IMPORT)) {
      const names = match[1].split(',').map(part => part.trim().split(/\s+as\s+/)[0]).filter(Boolean)
      const target = path.resolve(SCRIPTS, match[2])
      if (!existsSync(target)) {
        problems.push(`${file}: imports from ${match[2]}, which does not exist`)
        continue
      }
      let loaded
      try {
        loaded = await import(pathToFileURL(target).href)
      } catch (error) {
        problems.push(`${file}: could not load ${match[2]} (${String(error && error.message).split('\n')[0]})`)
        continue
      }
      for (const name of names) {
        if (!(name in loaded)) problems.push(`${file} imports ${name} from ${match[2]}, which does not export it`)
      }
    }
  }
  assert.deepEqual(problems, [], 'a script imports a name its target does not export, so it cannot even load')
})
