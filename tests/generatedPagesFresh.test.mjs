import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// The committed pages under public/ are generated from src/data/services.js. Nothing rebuilt them on a data
// commit, so the site kept printing facts the app had already corrected, and every test still passed because
// each one read whichever side it was written for. This test regenerates into a temp directory and compares,
// so a data change that never reached the site fails here instead of shipping a public page that disagrees
// with the app.
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const walk = dir => {
  const out = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walk(full))
    else out.push(full)
  }
  return out
}

test('the committed public pages match a fresh generator run', () => {
  const tmp = mkdtempSync(path.join(tmpdir(), 'rfq-seo-'))
  try {
    mkdirSync(path.join(tmp, 'public'), { recursive: true })
    const run = spawnSync(process.execPath, [path.join(repo, 'scripts/gen-seo.mjs')], { cwd: tmp, encoding: 'utf8' })
    assert.equal(run.status, 0, 'the generator itself failed: ' + (run.stderr || run.stdout))
    const generated = walk(path.join(tmp, 'public'))
    assert.ok(generated.length > 100, 'the generator produced almost nothing: ' + generated.length + ' files')
    const stale = []
    for (const file of generated) {
      const rel = path.relative(path.join(tmp, 'public'), file)
      const committed = path.join(repo, 'public', rel)
      let current = ''
      try { current = statSync(committed).isFile() ? readFileSync(committed, 'utf8') : '' } catch { /* missing */ }
      if (current !== readFileSync(file, 'utf8')) stale.push(rel)
    }
    // A page whose service left the data is stale in the other direction: nothing regenerates it, so it stays
    // published forever. Every service directory the site serves must be one the generator still produces.
    const fresh = new Set(generated.map(f => path.relative(path.join(tmp, 'public'), f)))
    for (const entry of readdirSync(path.join(repo, 'public/services'), { withFileTypes: true })) {
      if (!entry.isDirectory()) continue
      if (!fresh.has(path.join('services', entry.name, 'index.html'))) stale.push(path.join('services', entry.name, 'index.html') + ' (no longer generated)')
    }
    assert.deepEqual(stale, [], 'public/ is out of date with src/data/services.js. Run npm run seo and commit the output. Stale: ' + stale.join(', '))
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})
