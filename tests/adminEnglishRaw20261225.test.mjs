// The dashboard's raw-text pass. Its lookup coverage was already tested (every `at('…')` string has an English
// entry); what had no test was a literal that never goes through a lookup at all. scripts/admin-english-raw.mjs reads
// the dashboard sources and reports those, and this test keeps the count at zero (Ahmed, 25 Dec 2026).
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { rawAdminStrings } from '../scripts/admin-english-raw.mjs'

const RECORD = JSON.parse(readFileSync(new URL('../scripts/admin-english-raw.json', import.meta.url), 'utf8'))

function dashboardFiles() {
  const out = []
  for (const dir of ['src/admin', 'src']) {
    let names = []
    try { names = readdirSync(new URL(`../${dir}`, import.meta.url)) } catch { continue }
    for (const name of names) if (name.endsWith('.jsx')) out.push(`${dir}/${name}`)
  }
  return out
}

const scan = () => {
  const rows = []
  for (const file of dashboardFiles()) {
    const source = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')
    rows.push(...rawAdminStrings(source, file))
  }
  return rows
}

test('no dashboard screen renders Arabic that never went through a lookup', () => {
  const found = scan()
  const gaps = found.filter(row => !row.intentional)
  assert.deepEqual(gaps.map(row => `${row.file}:${row.line} ${row.text.slice(0, 40)}`), [],
    'a literal that renders on an English dashboard has to reach an at()/adminText() lookup')
})

test('every Arabic branch that is intentional is recorded, so a new one is a decision and not a default', () => {
  const intentional = [...new Set(scan().filter(row => row.intentional).map(row => `${row.file}:${row.line}`))]
  const recorded = [...new Set(RECORD.filter(row => row.bucket === 'intentional').map(row => `${row.file}:${row.line}`))]
  assert.deepEqual(intentional.sort(), recorded.sort(),
    'scripts/admin-english-raw.json is out of date: run node scripts/admin-english-raw.mjs --write')
})
