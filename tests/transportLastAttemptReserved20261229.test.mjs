// A day's last attempt is kept for the end of the day, not spent at noon.
//
// main, 29 Dec 2026: «يوم فاضله محاولة واحدة يتطلبس إلا بعد ٢٠:٠٠Z ... المحاولة اللى بتتحرق الظهر بتضيع على بيانات لسه
// بتتكوّن». The measurement behind it: at 12:14Z the clock called 2026-12-30 owed (2 of 3 attempts) and dispatched a
// read that started mid-day, on a day the source was still filling in.
//
// The clock's own decide block is lifted out of the workflow and run, the way the other queue tests do it, with the
// hour named instead of waited for.
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

function decideBlock() {
  const lines = readFileSync(new URL('../.github/workflows/transport-clock.yml', import.meta.url), 'utf8').split('\n')
  const startAt = lines.findIndex((line) => line.includes("node --input-type=module -e '"))
  assert.ok(startAt > -1, 'the decide step must still run its node block inline')
  const body = []
  for (const line of lines.slice(startAt + 1)) {
    if (line.trim() === "'") return body.join('\n')
    body.push(line)
  }
  throw new Error('the decide block has no closing quote')
}

const dir = mkdtempSync(join(tmpdir(), 'reserved-'))
const blockPath = join(dir, 'decide.mjs')

function run({ index, hourZ, today = '2026-12-29' }) {
  writeFileSync(blockPath, `globalThis.fetch = async () => ({ ok: true, json: async () => (${JSON.stringify(index)}) });\n${decideBlock()}`)
  writeFileSync('/tmp/checkpoint-index.json', JSON.stringify({}))
  const out = join(dir, `out-${hourZ}.txt`)
  writeFileSync(out, '')
  execFileSync(process.execPath, [blockPath], { encoding: 'utf8', env: { ...process.env, CLOCK_TODAY: today, CLOCK_HOUR_Z: String(hourZ), GITHUB_OUTPUT: out, FORCE: 'false' } })
  const outputs = {}
  for (const line of readFileSync(out, 'utf8').split('\n')) {
    const i = line.indexOf('=')
    if (i > 0) outputs[line.slice(0, i)] = line.slice(i + 1)
  }
  return outputs
}

// Yesterday published and complete, today published and complete, tomorrow missing: the queue's first owed day is
// tomorrow, and its counter says one attempt is left.
const index = {
  meta: {
    sets: {
      busesByDate: {
        '2026-12-29': { rows: 900, total: 900, complete: true, readFinishedAt: new Date().toISOString() },
        '2026-12-28': { rows: 996, total: 996, complete: true, readFinishedAt: new Date().toISOString() },
      },
      trainsByDate: { '2026-12-29': { rows: 19000, complete: true }, '2026-12-28': { rows: 19000, complete: true } },
    },
    readAttempts: { '2026-12-30': { attempts: 2, lastAt: new Date().toISOString(), baselineSize: 103 } },
  },
}

test('a day with one attempt left is not dispatched in the daytime', () => {
  const got = run({ index, hourZ: 12.2 })
  // The queue moves on to the next owed day (D+2 is read to fill the buffer), which is the clock's normal work - what
  // matters here is that the day with one attempt left is not the one it spends at noon.
  assert.notEqual(got.day, '2026-12-30', 'at 12:14Z the reserved attempt is not spent')
})

test('the same day is dispatched after 20:00Z', () => {
  const got = run({ index, hourZ: 20.1 })
  assert.equal(got.day, '2026-12-30', 'after 20:00Z the reserved attempt is spent')
  assert.equal(got.daily, 'true')
})
