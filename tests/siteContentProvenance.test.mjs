import test from 'node:test'
import assert from 'node:assert/strict'
import { featureNeedsSource, normalizeSiteContent, stampSiteReview, validateSiteContentPublication } from '../src/utils/siteContent.js'

// Our own copy needs no authority. A sentence that could be wrong about the world does, and the panel has to be
// able to say who last published a line and when without anyone typing it.

const feature = extra => ({ schemaVersion: 1, features: { services: { title: 'الخدمات', body: 'خدمة بسيطة', titleEn: '', bodyEn: '', reviewedAt: '2026-12-06', reviewedBy: 'owner@rafeeq.test', ...extra } }, trainNotes: {} })

test('a figure or a claim about a body of government asks for a source, plain copy does not', () => {
  assert.equal(featureNeedsSource({ body: 'من 9 لـ 5' }), true, 'a figure')
  assert.equal(featureNeedsSource({ body: 'بتصريح من وزارة الداخلية' }), true, 'a government claim')
  assert.equal(featureNeedsSource({ body: 'كل خدماتك في مكان واحد' }), false, 'plain copy')
})

test('a factual body does not publish without its own source, and does with one', () => {
  assert.equal(validateSiteContentPublication(feature({ body: 'الخدمة متاحة من 9 لـ 5' })), null, 'no source refused')
  assert.ok(validateSiteContentPublication(feature({ body: 'الخدمة متاحة من 9 لـ 5', source: 'https://www.gov.eg/services' })), 'source accepted')
})

test('plain copy publishes with provenance alone', () => {
  assert.ok(validateSiteContentPublication(feature({})), 'no source needed')
})

test('a publication without who reviewed it, or dated in the future, is refused', () => {
  assert.equal(validateSiteContentPublication(feature({ reviewedBy: '' })), null, 'no staff email')
  assert.equal(validateSiteContentPublication(feature({ reviewedAt: '2099-01-01' })), null, 'future date')
})

test('an old document still reads without provenance, so the panel never blanks a live site', () => {
  const legacy = { schemaVersion: 1, features: { services: { title: 'قديم', body: 'نص قديم', titleEn: '', bodyEn: '' } }, trainNotes: {} }
  assert.equal(validateSiteContentPublication(legacy), null, 'a new publish must carry provenance')
  assert.ok(validateSiteContentPublication(legacy, true), 'the legacy read still works')
})

test('the stamp comes from the session and keeps a source the reviewer already gave', () => {
  const stamped = stampSiteReview({ schemaVersion: 1, features: { services: { title: 'الخدمات', body: 'نص', source: 'https://www.gov.eg/x' } }, trainNotes: {} }, { email: 'editor@rafeeq.test', at: '2026-12-06' })
  assert.equal(stamped.features.services.reviewedBy, 'editor@rafeeq.test')
  assert.equal(stamped.features.services.reviewedAt, '2026-12-06')
  assert.equal(stamped.features.services.source, 'https://www.gov.eg/x')
  assert.equal(normalizeSiteContent(stamped).features.services.reviewedBy, 'editor@rafeeq.test', 'the read keeps the provenance')
})
