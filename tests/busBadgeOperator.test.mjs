import test from 'node:test'
import assert from 'node:assert/strict'
import { PUBLIC_BUSES } from '../src/data/transit.js'
import { gizaBusRows } from '../src/utils/gizaLines.js'
import { busBadge, busBadgeNumber, badgeIsPublishedNumber } from '../src/utils/busBadge.js'

test('the badge drops a leading operator name, because the operator is printed beside it', () => {
  assert.equal(busBadgeNumber({ no: 'هيئة النقل العام 2', type: 'هيئة النقل العام (CTA)' }), '2')
  assert.equal(busBadgeNumber({ no: 'هيئة النقل العام //69', type: 'هيئة النقل العام (CTA)' }), '//69')
  assert.equal(busBadgeNumber({ no: 'هيئة النقل العام 8ط', type: 'هيئة النقل العام (CTA)' }), '8ط')
  // A qualifier the document prints is part of the number and stays: two lines that differ only there
  // must not start looking identical.
  assert.equal(busBadgeNumber({ no: 'هيئة النقل العام خدمة 2', type: 'هيئة النقل العام (CTA)' }), 'خدمة 2')
  // A badge that does not begin with its operator keeps every word.
  assert.equal(busBadgeNumber({ no: 'نقل جماعي 1', type: 'شركات النقل الجماعي' }), 'نقل جماعي 1')
  assert.equal(busBadgeNumber({ no: 'أتوبيس 1018 (هيئة النقل العام)', type: 'هيئة النقل العام (CTA)' }), 'أتوبيس 1018 (هيئة النقل العام)')
})

test('a badge that is not a published number is untouched', () => {
  const giza = gizaBusRows()
  assert.ok(giza.length > 0)
  for (const row of giza) {
    assert.equal(badgeIsPublishedNumber(row), false)
    assert.equal(busBadgeNumber(row), busBadge(row))
    assert.equal(busBadgeNumber(row), String(row.type))
  }
  // Two catalog rows hold a badge with no digits at all; they keep it.
  const noDigits = PUBLIC_BUSES.filter((row) => badgeIsPublishedNumber(row) && !/\d/.test(String(busBadge(row))))
  assert.equal(noDigits.length, 2)
  for (const row of noDigits) assert.equal(busBadgeNumber(row), busBadge(row))
})

test('stripping the operator never costs a digit, and only operator-led badges change', () => {
  let changed = 0
  for (const row of PUBLIC_BUSES) {
    const before = busBadge(row)
    const after = busBadgeNumber(row)
    const digits = (text) => String(text).replace(/\D/g, '')
    assert.equal(digits(after), digits(before), `${row.id}: the badge lost a digit (${before} -> ${after})`)
    if (after !== before) {
      changed += 1
      assert.ok(String(before).startsWith(String(row.type).replace(/\s*\([^)]*\)\s*/g, ' ').trim()), `${row.id}: changed without a leading operator name`)
    }
  }
  // The operator's 2021 and 2025 editions print corridor 910 and 912 as the same route, so 910 was merged into 912, removed rather than hidden.
  // The operator's 2021 and 2025 editions print corridor 910 and 912 as the same route, so 910 was merged into 912, removed rather than hidden.
  assert.equal(changed, 332, `changed ${changed} badges, expected 332`)
})

test('the badge and the operator together identify a line, and today two rows still share one', () => {
  const seen = new Map()
  for (const row of PUBLIC_BUSES) {
    const key = `${busBadgeNumber(row)}|${row.type || ''}`
    if (!seen.has(key)) seen.set(key, [])
    seen.get(key).push(row)
  }
  const shared = [...seen.entries()].filter(([, rows]) => rows.length > 1)
  // 9 of these pairs already shared a badge before the operator was stripped (the catalog holds two
  // rows for the same line); 2 are the same line 982 and 988 imported twice, which now reads as what
  // it is. Neither is a rider-facing ambiguity the operator beside the number does not resolve.
  assert.equal(shared.length, 11, `shared badge+operator pairs: ${shared.map(([key]) => key).join(', ')}`)
})
