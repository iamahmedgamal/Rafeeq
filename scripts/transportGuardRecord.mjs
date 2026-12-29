// Records the transport guard's verdict where a person will actually see it.
//
// Why this exists (29 December 2026): the guard went red at 02:00 and the only place that said so was the Actions tab.
// Ahmed's rule is that a failure has to reach him - a banner in the dashboard, a state in the app - and both of those
// read the published index, not a run's log. So the guard now writes one short field into the index it just checked
// (`meta.guard`) and the same record into the pipeline's state file (`guard`).
//
// It writes only when the verdict changes: one commit when the guard goes red, one when it comes back. A guard that
// commits its own heartbeat twice a day is noise in the same history the day files live in.
//
// It publishes no prices and no days. The day data is untouched, so "the gate publishes the day" still holds; what is
// published here is the fact that a day is missing.
//
// Run: node scripts/transportGuardRecord.mjs --status ok|failed [--log /tmp/guard.txt] [--write]
import fs from 'node:fs'

const INDEX = 'public/data/transport-prices.index.json'
const STATE = 'public/data/transport-read-state.json'

const arg = (name, fallback = '') => {
  const i = process.argv.indexOf('--' + name)
  const v = i > -1 ? process.argv[i + 1] : ''
  return v && !v.startsWith('--') ? v : fallback
}
const write = process.argv.includes('--write')
const status = arg('status', 'failed') === 'ok' ? 'ok' : 'failed'
const logPath = arg('log', '/tmp/guard.txt')

const readJson = (file, fallback) => {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')) } catch { return fallback }
}

// The check prints `::error::` annotations; the marker is noise in a JSON field, so it is stripped here.
let text = ''
try { text = fs.readFileSync(logPath, 'utf8') } catch { /* a missing log is not a reason to skip the record */ }
const printed = text.split('\n').map((line) => line.replace(/^::error::/, '').trim()).filter(Boolean)
const gaps = printed.filter((line) => /gap|not serving|no set|could not be read|is not serving/i.test(line)).slice(0, 8)

const now = new Date().toISOString()
const record = status === 'ok'
  ? { ok: true, checkedAt: now }
  : { ok: false, failedAt: now, gaps: gaps.length ? gaps : ['the guard failed and printed nothing readable'] }

const state = readJson(STATE, {}) || {}
const index = readJson(INDEX, null)
const before = JSON.stringify(state.guard ?? null)
const same = status === 'ok' && state.guard && state.guard.ok === true

if (same) {
  console.log('guard record unchanged: the guard was already green, nothing written')
  process.exit(0)
}

state.schemaVersion = state.schemaVersion || 1
state.guard = record
state.updatedAt = now
if (index && typeof index === 'object') {
  index.meta = index.meta && typeof index.meta === 'object' ? index.meta : {}
  index.meta.guard = record
}

if (write) {
  fs.writeFileSync(STATE, JSON.stringify(state, null, 1) + '\n')
  // The index is written with the same one-space shape mark-missed-days.mjs and the publisher use, so this edit does
  // not reformat a file whose whole diff should stay about one field.
  if (index && typeof index === 'object') fs.writeFileSync(INDEX, JSON.stringify(index, null, 1) + '\n')
  console.log(`guard record written (${status}); was ${before}`)
}
console.log(JSON.stringify(record, null, 1))
