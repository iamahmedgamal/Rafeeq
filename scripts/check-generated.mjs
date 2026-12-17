// Fails when the committed public/ output no longer matches what the generators produce.
// The site serves public/ as committed, and `npm run build` does not run the generators, so a
// change to the data or to a generator silently never reaches the site. This regenerates both
// into a temp directory and compares file by file. The generators are pure functions of the
// repo's own data (no network, no clock), so this is safe to run before a build.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { fileURLToPath } from 'node:url'
const repo = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const GENERATORS = ['scripts/gen-seo.mjs', 'scripts/gen-privacy-head.mjs', 'scripts/gen-government-sources.mjs', 'scripts/gen-transit-pages.mjs', 'scripts/gen-transport-price-index.mjs']
const SHOWN = 20

function walk(dir, base = dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(p, base, out)
    else out.push(path.relative(base, p))
  }
  return out
}

const tmp = mkdtempSync(path.join(os.tmpdir(), 'rafeeq-generated-'))
try {
  for (const generator of GENERATORS) {
    execFileSync(process.execPath, [path.join(repo, generator)], { cwd: tmp, stdio: 'pipe' })
  }
  const produced = walk(path.join(tmp, 'public'))
  const missing = []
  const stale = []
  for (const rel of produced) {
    const committed = path.join(repo, 'public', rel)
    if (!existsSync(committed)) missing.push(rel)
    else if (!readFileSync(committed).equals(readFileSync(path.join(tmp, 'public', rel)))) stale.push(rel)
  }
  if (missing.length || stale.length) {
    console.error('public/ is out of date with the generators. Run: npm run seo && npm run sources:generate && npm run transit:generate, then commit public/.')
    for (const rel of missing.slice(0, SHOWN)) console.error(`  missing ${rel}`)
    for (const rel of stale.slice(0, SHOWN)) console.error(`  stale   ${rel}`)
    const total = missing.length + stale.length
    if (total > SHOWN * 2) console.error(`  ... ${total - SHOWN * 2} more`)
    process.exitCode = 1
  } else {
    console.log(`generated output matches public/ (${produced.length} files)`)
  }
} finally {
  rmSync(tmp, { recursive: true, force: true })
}
