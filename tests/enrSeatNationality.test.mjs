import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Read live on the official booking page on 8 Dec 2026 at 23:02 Cairo: the page states, in its own words,
// that ticket reservation is for Egyptian nationality only and that reservation for other nationalities is
// under construction, and that the ticket price includes no additional services. A fare printed in the app
// without that is a number under an incomplete label, so the seat card has to carry it.
const src = readFileSync(new URL('../src/components/EnrSeatCheck.jsx', import.meta.url), 'utf8')
const normal = src.slice(src.indexOf('data-testid="enr-seat-check"'))

test('the seat card says whose nationality the fare is for, in the words of the official site', () => {
  assert.match(normal, /data-testid="enr-seat-nationality"/)
  assert.match(normal, /للمصريين بس/)
  assert.match(normal, /حجز الجنسيات التانية لسه تحت التنفيذ/)
  assert.match(normal, /مش شاملة أي خدمات إضافية/)
})

test('the sentence sits with the fares and the link, so no state shows a price without it', () => {
  const nationalityAt = normal.indexOf('data-testid="enr-seat-nationality"')
  const linkAt = normal.indexOf('الحجز الرسمي للخط والتاريخ ده')
  const faresAt = normal.indexOf('data-testid="enr-seat-ok"')
  assert.ok(faresAt > 0 && nationalityAt > faresAt, 'after the fares block')
  assert.ok(linkAt > nationalityAt, 'before the official link')
})
