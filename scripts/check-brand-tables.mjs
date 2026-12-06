// Does the shipped brand data still match what the corpus produces?
//
// The check the corpus agreement module was written for, done without a parser: run the generator
// into a temporary directory and compare the bytes it writes with the two files that ship. Nothing
// stands between the check and the truth, there is no second copy of the tables to keep in sync, and
// it catches more than a fold could: a table that is internally consistent but no longer agrees with
// the corpus fails here exactly like a stale one.
//
//   node scripts/check-brand-tables.mjs
//
// Exit 0 = the shipped files are what the corpus produces. 1 = they differ. 2 = the generator failed.

import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const corpus = path.join(root, 'docs/data/boycott-corpus-2026-12-05.json')
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'brand-tables-'))
const targets = [
  ['src/data/boycottBrandReference.js', 'boycottBrandReference.js'],
  ['src/data/brandAliases.js', 'brandAliases.js'],
]

let failed = false
try {
  execFileSync(process.execPath, [
    path.join(root, 'scripts/generate-brand-reference.mjs'),
    '--corpus', corpus,
    '--out', path.join(tmp, 'boycottBrandReference.js'),
    '--aliases-out', path.join(tmp, 'brandAliases.js'),
  ], { cwd: root, stdio: ['ignore', 'ignore', 'inherit'] })

  for (const [shippedRel, generatedName] of targets) {
    const shipped = fs.readFileSync(path.join(root, shippedRel), 'utf8')
    const generated = fs.readFileSync(path.join(tmp, generatedName), 'utf8')
    if (shipped === generated) {
      console.log('agrees with the corpus :', shippedRel)
      continue
    }
    failed = true
    const a = shipped.split('\n')
    const b = generated.split('\n')
    let line = 0
    while (line < a.length && line < b.length && a[line] === b[line]) line++
    console.error('DISAGREES at ' + shippedRel + ' line ' + (line + 1))
    console.error('  shipped  : ' + (a[line] || '').slice(0, 160))
    console.error('  generated: ' + (b[line] || '').slice(0, 160))
  }
} catch (e) {
  if (e && e.status !== undefined) {
    // A generator that merges into the shipped table cannot be checked this way: its output would be a
    // function of the thing being checked, so the comparison would pass whenever the corpus adds nothing.
    // Name that plainly instead of surfacing the generator's own exit code.
    console.error('the generator could not produce a table from the corpus alone.')
    console.error('This comparison needs a generator whose output depends on the corpus and the templates only;')
    console.error('a generator that reads the shipped table as an input cannot be byte-compared against it.')
    process.exit(2)
  }
  throw e
} finally {
  fs.rmSync(tmp, { recursive: true, force: true })
}

if (failed) {
  console.error('the shipped brand tables are not what the corpus produces: run npm run brand:generate')
  process.exit(1)
}
console.log('brand data agrees with the corpus')
