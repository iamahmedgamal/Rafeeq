// The site serves public/ as committed, and the generators are the only thing that knows what those pages should
// say. Before this rule, `npm run build` never ran them: a price or a transit line could change and the site kept
// serving the old page, and 152 files once drifted this way. The rule is: the build generates the pages itself, a
// generator that fails stops the build instead of publishing stale numbers, and check:generated stays in prebuild as
// the net that catches a committed page which disagrees with its generator.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
const scripts = pkg.scripts || {}
const order = line => (line || '').split('&&').map(part => part.trim())

test('the build generates the pages before vite runs', () => {
  const steps = order(scripts.build)
  assert.ok(steps.includes('npm run generate:pages'), 'the build runs the generators: ' + scripts.build)
  assert.ok(
    steps.indexOf('npm run generate:pages') < steps.findIndex(s => s.startsWith('vite build')),
    'and it does so before vite build, so vite copies fresh pages into dist'
  )
})

test('generate:pages is the three generators the site depends on, and nothing else', () => {
  assert.equal(scripts['generate:pages'], 'npm run seo && npm run sources:generate && npm run transit:generate')
  for (const generator of ['seo', 'sources:generate', 'transit:generate']) {
    assert.ok(scripts[generator], generator + ' is still a script')
  }
})

test('a generator that fails stops the build instead of publishing an old page', () => {
  // npm stops a `&&` chain at the first non-zero exit, so the generators have to sit in one chain with the build.
  const steps = order(scripts.build)
  assert.ok(steps.includes('npm run generate:pages') && steps.includes('vite build'))
  assert.ok(scripts['generate:pages'].includes('&&'), 'the three generators run in one failing chain')
})

test('check:generated stays in prebuild as the safety net', () => {
  assert.equal(scripts['check:generated'], 'node scripts/check-generated.mjs')
  assert.ok(order(scripts.prebuild).includes('npm run check:generated'), 'prebuild still checks the committed pages')
  // The checker is what fails loudly when the committed output and a fresh run disagree.
  const checker = readFileSync(new URL('../scripts/check-generated.mjs', import.meta.url), 'utf8')
  assert.ok(checker.includes("process.exitCode = 1"), 'the checker fails the run on a difference')
  assert.ok(checker.includes('gen-seo.mjs') && checker.includes('gen-government-sources.mjs') && checker.includes('gen-transit-pages.mjs'))
})
