// 28 Dec 2026: `deploy check` went red on a docs commit with
//   `could not verify: serving 0f84820f, expected 50a2cdf1 after 240s · this push changed 1 file(s) the build reads,
//    starting with README.md`
// README.md is not a file the build reads - the build gate skips it (`isIgnored`: a .md outside public/ and src/) - but
// this check kept its own two lists and never asked the gate. So the check called a push a build that the site had
// correctly not built, and every docs or workflow commit would have been red. Main's rule: the check asks the gate,
// and a check that cannot read its answer is `unknown`, not failed.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { buildInputs, isIgnored } from '../scripts/build-gate.mjs'

test('a docs, workflow or test commit is not a build input', () => {
  const files = ['README.md', 'docs/verifying-github-files.md', '.github/workflows/transport-clock.yml', 'tests/x.test.mjs', '.gitignore']
  assert.deepEqual(buildInputs(files), [], 'none of these is read by a build')
  for (const file of files) assert.equal(isIgnored(file), true, file)
})

test('an app, data or config change is a build input', () => {
  const files = ['src/App.jsx', 'public/data/transport-prices.index.json', 'package.json', 'functions/_middleware.js']
  assert.deepEqual(buildInputs(files), files)
})

test('markdown the site serves still counts: the rule is the gate, not the extension', () => {
  assert.deepEqual(buildInputs(['public/terms.md', 'src/notes.md']), ['public/terms.md', 'src/notes.md'])
})

test('the check asks the gate instead of keeping its own list', () => {
  const source = readFileSync(new URL('../scripts/check-deploy.mjs', import.meta.url), 'utf8')
  assert.match(source, /import \{buildInputs\} from '\.\/build-gate\.mjs'/)
  assert.ok(!source.includes('IGNORED_PREFIXES'), 'a second copy of the ignore rule is how this drifted')
  assert.match(source, /skipped\.unknown/, 'a diff it cannot read is unknown, not a missing deploy')
})
