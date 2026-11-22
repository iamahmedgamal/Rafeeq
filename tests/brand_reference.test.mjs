import test from 'node:test'
import assert from 'node:assert/strict'
import { BOYCOTT_BRAND_REFERENCE, BOYCOTT_TIERS } from '../src/data/boycottBrandReference.js'

test('brand reference rows are sourced, dated, tiered and never say safe', () => {
  assert.ok(BOYCOTT_BRAND_REFERENCE.length > 40)
  const keys = new Set()
  for (const r of BOYCOTT_BRAND_REFERENCE) {
    assert.ok(BOYCOTT_TIERS[r.tier], r.brand)
    assert.match(r.source, /^https:\/\//)
    assert.match(r.checkedAt, /^\d{4}-\d{2}-\d{2}$/)
    assert.ok(r.brand)
    const k = r.brand.toLowerCase() + r.tier; assert.ok(!keys.has(k)); keys.add(k)
  }
  for (const t of Object.values(BOYCOTT_TIERS)) assert.ok(!/آمن|safe|ليست مقاطعة|not boycott/i.test(t.ar + t.en))
  assert.ok(Object.values(BOYCOTT_TIERS).filter(t => t.kind === 'press').every(t => t.publishedAt && t.ar.includes(t.publishedAt.slice(0, 4))))
  assert.ok(!BOYCOTT_BRAND_REFERENCE.some(r => /ethicalconsumer/.test(r.source)))
})
