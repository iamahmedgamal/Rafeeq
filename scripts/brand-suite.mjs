// The brand suite, listed by file so the number means the same thing every run.
//
// The number moved once because a hand-typed command left one file out: tests/brandAlStrip.test.mjs,
// six tests, dropped by writing the list from memory instead of from the directory. This script is the
// list. Every batch runs it, and the count it prints is the count that goes in the report.
//
//   node scripts/brand-suite.mjs
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const files = [
  'tests/brandAlStrip.test.mjs',
  'tests/brandAliasAmbiguity.test.mjs',
  'tests/brandAliasKeysReadable.test.mjs',
  'tests/brandAliasSingleClaim.test.mjs',
  'tests/brandAliasSpelling.test.mjs',
  'tests/brandCardNoFalseClearance.test.mjs',
  'tests/brandDraftRows.test.mjs',
  'tests/brandLogoPairs.test.mjs',
  'tests/brandNonTokens.test.mjs',
  'tests/brandNotRuledTier.test.mjs',
  'tests/brandOverlay.test.mjs',
  'tests/brandPrefix.test.mjs',
  'tests/brandPresentationTruth.test.mjs',
  'tests/brandReferencePublishedRows.test.mjs',
  'tests/brandReferenceStates.test.mjs',
  'tests/brandRowGivesTextTheSpace.test.mjs',
  'tests/brandSourceLinkGuard.test.mjs',
  'tests/brandUntieredRow.test.mjs',
  'tests/brand_alias.test.mjs',
  'tests/brand_reference.test.mjs',
  'tests/companyIdentityReference.test.mjs',
  'tests/dataDaysInWords.test.mjs',
  'tests/ownerRulingTier.test.mjs',
  'tests/sourcesPageProducts.test.mjs',
]
const missing = files.filter((f) => !existsSync(path.join(root, f)))
if (missing.length) {
  console.error('brand suite: these files are gone, which changes what the suite covers:', missing.join(', '))
  process.exit(2)
}
const run = spawnSync(process.execPath, ['--test', ...files], { cwd: root, encoding: 'utf8' })
const output = (run.stdout || '') + (run.stderr || '')
process.stdout.write(output)
const summary = output.match(/# tests (\d+)[\s\S]*?# pass (\d+)[\s\S]*?# fail (\d+)/)
if (!summary) { console.error('brand suite: no summary line, treat as a failure'); process.exit(1) }
console.log(`\nbrand suite: ${files.length} files · ${summary[1]} tests · ${summary[2]} pass · ${summary[3]} fail`)
process.exit(run.status === 0 ? 0 : 1)
