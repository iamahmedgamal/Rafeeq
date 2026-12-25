import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

// A source guard, not a behaviour test: every place that recomputes a bus day's flag has to hand the operator network
// to the rule. Two call sites shipped without it (scripts/recompute-bus-day-complete.mjs and
// scripts/add-train-files-to-sets.mjs) and the omission is invisible - the rule simply does not run and the row share
// alone says "complete". The behaviour test for the recompute script is
// tests/transportRecomputeHonoursOperatorNetwork20261225.test.mjs; this one keeps a third call site from appearing.
const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8')
test('every markBusDayComplete call outside the rule itself passes the operator network', () => {
  for (const file of ['scripts/recompute-bus-day-complete.mjs', 'scripts/add-train-files-to-sets.mjs']) {
    // One call per line in these files, so a line is the unit: the call's own arguments contain parentheses
    // (baselineOf(index, 'buses')), and a parenthesis-counting regex would stop before the network argument.
    const calls = read(file).split('\n').filter(line => line.includes('markBusDayComplete(') && !line.includes('import'))
    assert.ok(calls.length > 0, `${file} no longer calls the rule; update this guard`)
    for (const call of calls) assert.match(call, /network/, `${file}: a call recomputes the flag without the operator network`)
  }
})
