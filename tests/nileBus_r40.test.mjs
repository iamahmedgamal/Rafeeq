import test from 'node:test'
import assert from 'node:assert/strict'
import { NILE_BUS } from '../src/data/nileBus.js'
test('nile bus: sourced, no fares, no coordinates, Latin digits', () => {
  const s = JSON.stringify(NILE_BUS)
  assert.ok(NILE_BUS.routes.every(r => r.sources.every(u => u.startsWith('https://'))))
  assert.ok(!/"(fare|lat|lng)"/.test(s))
  assert.ok(!/[\u0660-\u0669]/.test(s))
})
