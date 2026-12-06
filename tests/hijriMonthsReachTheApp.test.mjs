// The dashboard promises that a month it saves is the month the apps read. The chain is: hosted file ->
// syncEgyptMonths -> the key egyptStartRows() merges -> the date the reader sees. This walks the chain end to
// end, because every link was written and tested already and the chain was still dead at the last one.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const { syncEgyptMonths } = await import('../src/utils/hijriMonthsSync.js')

const manual = (hm, start) => ({ hy: 1448, hm, start, sourceKind: 'manual', source: '', confirmedBy: 'admin@rafeeq.app', confirmedAt: '2026-12-10T21:00:00Z' })

test('a month in the hosted file reaches the rows the date code reads', async () => {
  const store = new Map()
  globalThis.localStorage = {
    getItem: key => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: key => store.delete(key)
  }
  try {
    const fetchImpl = async () => ({ ok: true, json: async () => ({ schemaVersion: 1, rows: [manual(7, '2026-12-10')] }) })
    const result = await syncEgyptMonths({ fetchImpl, storage: globalThis.localStorage })
    assert.equal(result.updated, true, 'the file was stored')
    const { egyptStartRows } = await import('../src/utils/hijriEgypt.js')
    const found = egyptStartRows().find(row => Number(row.hy) === 1448 && Number(row.hm) === 7)
    assert.ok(found, 'the saved month is in the rows egyptStartRows() returns')
    assert.equal(found.start, '2026-12-10')
  } finally {
    delete globalThis.localStorage
  }
})

test('the app runs the sync at start and repaints once when it lands', () => {
  const source = readFileSync(new URL('../src/main.jsx', import.meta.url), 'utf8')
  assert.match(source, /import \{syncEgyptMonths\} from '\.\/utils\/hijriMonthsSync'/, 'the entry imports the sync')
  assert.match(source, /syncEgyptMonths\(\)/, 'and calls it')
  assert.match(source, /if\(result\.updated\)paint\(\)/, 'repainting only when the file actually landed')
})
