import test from 'node:test'
import assert from 'node:assert/strict'
import { BOYCOTT_BRAND_REFERENCE, BOYCOTT_TIERS } from '../src/data/boycottBrandReference.js'

test('brand reference rows are sourced, dated, tiered and never say safe', () => {
  assert.ok(BOYCOTT_BRAND_REFERENCE.length > 40)
  const keys = new Set()
  // Re-pinned 05/12/2026 (owner ruling): a handful of Egyptian first-party sites serve no TLS at
  // all, so their pages are cited over plain http. The allowance is an exact host list, not a
  // relaxed pattern: a new plain-http source still fails the suite until someone adds its host here.
  const PLAIN_HTTP_HOSTS = new Set(['elarosatea.com', 'puvana.com', 'badawygroup.net', 'expoegypt.gov.eg'])
  // Re-pinned 06/12/2026 (main ruling): a row may carry no source at all when the corpus could not
  // find a page that states its reason - a wrong page was removed rather than kept. The allowance is
  // pinned to the lane's dated no-source note, not to an empty string: the note must carry an ISO
  // date AND say why no page exists, so a row that loses its source by accident still fails here.
  const NO_SOURCE_NOTE = /\b\d{1,2} (January|February|March|April|May|June|July|August|September|October|November|December) 20\d{2}\b/
  const NO_SOURCE_PHRASE = /no page exists|no page states the reason|no sourceUrl/i
  for (const r of BOYCOTT_BRAND_REFERENCE) {
    assert.ok(BOYCOTT_TIERS[r.tier], r.brand)
    if (!r.source) {
      assert.match(String(r.note || ''), NO_SOURCE_NOTE, `${r.brand} has no source and no dated note`)
      assert.match(String(r.note || ''), NO_SOURCE_PHRASE, `${r.brand} has no source and no reason for it`)
      continue
    }
    if (/^http:\/\//.test(r.source)) {
      assert.ok(PLAIN_HTTP_HOSTS.has(new URL(r.source).hostname.replace(/^www\./, '')), `${r.brand} cites an unlisted plain-http host`)
      continue
    }
    assert.match(r.source, /^https:\/\//)
    assert.match(r.checkedAt, /^\d{4}-\d{2}-\d{2}$/)
    assert.ok(r.brand)
    const k = r.brand.toLowerCase() + r.tier; assert.ok(!keys.has(k)); keys.add(k)
  }
  for (const t of Object.values(BOYCOTT_TIERS)) assert.ok(!/آمن|safe|ليست مقاطعة|not boycott/i.test(t.ar + t.en))
  assert.ok(Object.values(BOYCOTT_TIERS).filter(t => t.kind === 'press').every(t => t.publishedAt && t.ar.includes(t.publishedAt.slice(0, 4))))
  assert.ok(!BOYCOTT_BRAND_REFERENCE.some(r => /ethicalconsumer/.test(r.source)))
})
