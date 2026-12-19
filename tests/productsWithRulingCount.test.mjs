import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

// The count of products that carry a ruling is quoted to the owner, so it is measured by the script in the repo and
// never by hand. This test holds the script to its contract: it prints two whole numbers, the ruled ones are a real
// part of the whole, and every path that can supply a brand is reported apart.
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')

test('the products-with-a-ruling count is measured, not typed', () => {
  const out = execFileSync(process.execPath, [path.join(root, 'scripts/count-products-with-ruling.mjs'), '--json'], { encoding: 'utf8' })
  const report = JSON.parse(out)
  for (const key of ['withRuling', 'total', 'fromPack', 'fromRecord', 'ownVerdict']) {
    assert.equal(Number.isInteger(report[key]), true, `${key} is not a whole number`)
  }
  assert.ok(report.total > 0, 'no products were read at all')
  assert.ok(report.withRuling > 0, 'no product carries a ruling, which cannot be true of this catalogue')
  assert.ok(report.withRuling <= report.total, 'more products carry a ruling than exist')
  assert.equal(report.withRuling, report.fromPack + report.fromRecord + report.ownVerdict, 'the parts do not add up to the whole')
})
