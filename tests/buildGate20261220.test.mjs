import test from 'node:test'
import assert from 'node:assert/strict'
import { decide, isIgnored, projectHost, MAX_LISTED_FILES } from '../scripts/build-gate.mjs'

// The gate decides whether a Cloudflare build runs at all, so its rules are asserted one by one: the only mistake that
// matters is skipping a build that was needed, and every uncertainty below has to fall on the "build" side.

test('documentation, tests, workflows and the native app are not inputs to the site build', () => {
  for (const path of ['docs/DASHBOARD_DEPLOY_RULE.md', 'tests/userSync.test.mjs', '.github/workflows/pr-check.yml', 'app/src/main/java/A.kt', 'README.md', 'CLAUDE.md', '.gitignore']) {
    assert.equal(isIgnored(path), true, path)
  }
})

test('anything the build reads is an input', () => {
  for (const path of ['package.json', 'vite.config.js', 'src/App.jsx', 'public/privacy.html', 'scripts/generate-pages.mjs', 'index.html', 'site-mode.json', 'firestore.rules', 'public/data/products.json']) {
    assert.equal(isIgnored(path), false, path)
  }
  // Markdown that is served by the site is content, not documentation.
  assert.equal(isIgnored('public/notes.md'), false)
  assert.equal(isIgnored('src/content/help.md'), false)
})

test('every uncertainty builds', () => {
  assert.equal(decide({ files: null, onCloudflare: true }).build, true, 'no file list')
  assert.equal(decide({ files: [], onCloudflare: true }).build, true, 'no files to compare')
  assert.equal(decide({ files: ['docs/a.md'], onCloudflare: true, truncated: true }).build, true, 'truncated list')
  assert.equal(decide({ files: ['docs/a.md'], onCloudflare: false }).build, true, 'not a Cloudflare build')
  assert.equal(decide({ files: ['docs/a.md'], onCloudflare: true, force: true }).build, true, 'forced')
  const many = Array.from({ length: MAX_LISTED_FILES }, (_, i) => `docs/${i}.md`)
  assert.equal(decide({ files: many, onCloudflare: true }).build, true, 'a full page of files may be a truncated one')
})

test('a commit that only touches documentation skips the build, and says why', () => {
  const decision = decide({ files: ['docs/DASHBOARD_DEPLOY_RULE.md', 'tests/x.test.mjs'], onCloudflare: true })
  assert.equal(decision.build, false)
  assert.match(decision.reason, /^no-input-changed:/)
})

test('one input file among documentation builds, and names the file', () => {
  const decision = decide({ files: ['docs/a.md', 'src/App.jsx'], onCloudflare: true })
  assert.equal(decision.build, true)
  assert.equal(decision.reason, 'input-changed:src/App.jsx')
})

test('a skipped build is a failed build, so production can never be replaced by an empty output', async () => {
  // The exit code is the contract: 0 means "build succeeded, publish this", and a skip has nothing to publish.
  const source = await import('node:fs/promises').then(fs => fs.readFile(new URL('../scripts/build-gate.mjs', import.meta.url), 'utf8'))
  const skipBlock = source.slice(source.indexOf('nothing the site is built from changed'))
  assert.match(skipBlock.slice(0, 400), /return 1/, 'the skip path returns 1')
})

test('the project host comes from the deployment URL, and an unknown shape yields nothing', () => {
  assert.equal(projectHost('https://a1b2c3.rafeeq-eg.pages.dev'), 'rafeeq-eg')
  assert.equal(projectHost('https://rafeeq-panel.pages.dev'), 'rafeeq-panel')
  assert.equal(projectHost('https://abc.ijimmy.pages.dev/'), 'ijimmy')
  assert.equal(projectHost('https://example.com'), '')
  assert.equal(projectHost(''), '')
})
