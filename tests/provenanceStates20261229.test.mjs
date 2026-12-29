// "No source" is three states, not one (main, 29 Dec 2026).
//
// Forcing a source on something we defined - a join map, a classification, an order, a schema, a registry, the site's
// own pages - produces an invented source, which is the one thing the rule forbids. A tip's source is a thread, not a
// published url. So a file declares `external` (the default), `internal` or `community` in an exported
// `*_PROVENANCE` object with a reason in Arabic, in the file itself, and the audit counts "no source" only for
// external rows that carry no link and no place in a declared document.
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'

const audit = () => JSON.parse(execFileSync(process.execPath, ['scripts/audit-provenance.mjs', '--json'], { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 }))

test('internal and community files are accepted states, not exceptions', () => {
  const report = audit()
  const internal = report.perFile.filter((entry) => entry.provenance === 'internal')
  const community = report.perFile.filter((entry) => entry.provenance === 'community')
  assert.ok(internal.length >= 7, `the files we defined declare it: ${internal.length}`)
  assert.ok(community.length >= 1, 'the community tips declare theirs')
  assert.equal(report.split.filesDeclaredWithoutAReason.length, 0, 'every declaration carries a reason')
  for (const entry of [...internal, ...community]) {
    assert.ok(entry.provenanceReason.trim().length > 10, `${entry.file} says why in Arabic`)
    assert.equal(entry.nothing, 0, `${entry.file} is not counted as a row with nothing behind it`)
    assert.ok(!report.filesWithoutAnySource.some((row) => row.file === entry.file), `${entry.file} is not in the no-source list`)
  }
})

test('an external row still needs a link or a place in a declared document', () => {
  const report = audit()
  for (const entry of report.perFile.filter((row) => row.provenance === 'external')) {
    const declared = entry.setProvenance.reduce((n, set) => n + set.rows, 0)
    assert.equal(entry.nothing + entry.unconfirmed + entry.withOwnSource + entry.coveredByFile + declared, entry.rows, `${entry.file} adds up`)
  }
  const transit = report.perFile.find((entry) => entry.file.endsWith('src/data/transit.js'))
  assert.ok(transit.nothing > 0, 'a row from an outside document with no link is still counted as missing')
  assert.equal(transit.provenance, 'external', 'and the default state is external')
})

// 29 Dec 2026 (main): a row we know is unconfirmed is a different fact from a row with nothing behind it - "we have not
// checked" against "we have nothing to check against". It says so itself and it is counted under its own name.
test('a row marked unconfirmed is counted as unconfirmed, not as a row with no source', () => {
  const report = audit()
  assert.ok(report.split.rowsUnconfirmed > 0, 'the transit rows that say unconfirmed are counted')
  const transit = report.perFile.find((entry) => entry.file.endsWith('src/data/transit.js'))
  assert.ok(transit.unconfirmed > 0, 'transit.js carries them')
  const declaredRows = transit.setProvenance.reduce((n, set) => n + set.rows, 0)
  assert.ok(declaredRows > 0, 'the sets declared community/internal are counted, and they are why the file is not all external')
  assert.equal(transit.nothing + transit.unconfirmed + transit.withOwnSource + transit.coveredByFile + declaredRows, transit.rows, 'and the parts add up to the file')
})
