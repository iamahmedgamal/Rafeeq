// The catalogue generator rewrote public/data/products.json and its manifest on import, and one test imports a
// single helper from it (isCodeLike). So running the suite regenerated the catalogue from whatever sources the clone
// had: 14273 raw rows became 7866 and two app-asset sources vanished, and that is how they reached a commit (23 Dec
// 2026). The writing now sits behind a "this file was run" check. The proof is a subprocess: it imports the module
// with --out pointed at a temporary file, so a regression writes there instead of into public/, and the file is
// checked for absence.
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

const moduleUrl = new URL('../scripts/generate-app-products.mjs', import.meta.url).href
const root = new URL('..', import.meta.url).pathname

test('importing the generator writes nothing', () => {
  // The probe is a repo-relative name because the generator joins --out onto the repository root: this is exactly the
  // path it would write to, so a regression shows up here instead of in public/data.
  const name = `.probe-products-${process.pid}.json`
  const probe = join(root, name)
  const manifest = probe.replace(/\.json$/, '.manifest.json')
  const clean = () => { rmSync(probe, { force: true }); rmSync(manifest, { force: true }) }
  clean()
  try {
    execFileSync('node', ['--input-type=module', '-e', `await import(${JSON.stringify(moduleUrl)})`, '--', '--out', name], { cwd: root, encoding: 'utf8', timeout: 60000 })
    assert.equal(existsSync(probe), false, 'importing the generator wrote a catalogue')
    assert.equal(existsSync(manifest), false, 'importing the generator wrote a manifest')
  } finally { clean() }
})

// A source that is missing has to stop the run: the generator used to skip it and write a smaller catalogue, which is
// how 14273 raw rows became 7866 and reached a commit (23 Dec 2026). A warning nobody reads is what allowed that.
test('a missing source stops the run and names the file it expected', () => {
  const empty = mkdtempSync(join(tmpdir(), 'rafeeq-products-missing-'))
  try {
    const run = spawnSync('node', [join(root, 'scripts/generate-app-products.mjs'), '--check'], {
      cwd: root, encoding: 'utf8', timeout: 60000, env: { ...process.env, RAFEEQ_APP_DATA: empty }
    })
    assert.equal(run.status, 2, 'a partial set of sources is a refusal, not a smaller catalogue')
    assert.match(run.stderr, /missing source: app assets productsOffEgypt\.json/)
    assert.match(run.stderr, /expected at: .*productsOffEgypt\.json/)
    assert.match(run.stderr, /app assets productsOffEgypt622\.json/)
  } finally { rmSync(empty, { recursive: true, force: true }) }
})

test('running it still does the work, so the guard did not switch the generator off', () => {
  // --check runs the same tail without writing. The two app sources are stubbed as empty arrays so this test does not
  // depend on the machine: the point is that the tail runs and reports its own result, not how many rows it found.
  const data = mkdtempSync(join(tmpdir(), 'rafeeq-products-data-'))
  for (const name of ['productsOffEgypt.json', 'productsOffEgypt622.json']) writeFileSync(join(data, name), '[]')
  try {
    const run = spawnSync('node', [join(root, 'scripts/generate-app-products.mjs'), '--check'], {
      cwd: root, encoding: 'utf8', timeout: 60000, env: { ...process.env, RAFEEQ_APP_DATA: data }
    })
    // «app products ok» in lowercase when the file is in step, «APP PRODUCTS STALE» in capitals when it is not: the
    // case is not the meaning, and the first version of this assertion matched only the capitals (23 Dec).
    assert.match(run.stdout, /app products (ok|STALE): \d+ rows/i, 'the generator ran and reported its own result')
    assert.ok([0, 1].includes(run.status), 'and exited on its own terms: ' + run.status)
  } finally { rmSync(data, { recursive: true, force: true }) }
})
