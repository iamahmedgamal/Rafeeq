import test from 'node:test'
import assert from 'node:assert/strict'
import { install, serviceAccount, respond, ROOT } from './helpers/publishedSettingsFake.mjs'

// The commit-shape test proves the envelope. This one proves what each kind actually writes: the
// document body must equal that kind's normalised payload, and the two kinds that filter must publish
// only the published template and only the enabled asset. A normaliser bug would pass everything else.
const { handlePublishedSettings, validatePublication } = await import('../server/_publishedSettings.js')

const JPEG = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCACAAIADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDkKKKK7TiCiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKAP/9k='

// A WebP whose header declares 1200x498 and whose bytes are inside the 50 KB budget: the shape the prayer-card
// document accepts. Nothing here is a photograph; the licensed ones arrive as files in public/prayer-cards/.
const cardWebp = (() => {
  const bytes = Buffer.alloc(30 + 20000)
  bytes.write('RIFF', 0, 'latin1'); bytes.writeUInt32LE(20022, 4); bytes.write('WEBP', 8, 'latin1')
  bytes.write('VP8L', 12, 'latin1'); bytes.writeUInt32LE(20010, 16); bytes.writeUInt8(0x2f, 20)
  bytes.writeUInt32LE((1199 | (497 << 14)) >>> 0, 21)
  return 'data:image/webp;base64,' + bytes.toString('base64')
})()

export const PAYLOADS = {
  entitlements: { schemaVersion: 1, documentMiB: 5, vaultMiB: 20 },
  liveControl: { schemaVersion: 1, cards: [{ id: 'services', state: 'maintenance' }] },
  productCriteria: { required: ['campaign'] },
  cardTemplates: { schemaVersion: 1, templates: [
    { id: 'fixture', title: 'Card', body: 'General information', source: 'https://example.test/source', palette: 'nile', published: true },
    { id: 'draft', title: 'Draft', body: 'Draft body text', source: 'https://example.test/d', palette: 'sand', published: false }
  ] },
  profileAssets: { schemaVersion: 1, assets: [
    { id: 'studio_avatar-1', name: 'Avatar', kind: 'avatar', access: 'free', image: JPEG, enabled: true },
    { id: 'studio_avatar-2', name: 'Avatar off', kind: 'avatar', access: 'pro', image: JPEG, enabled: false }
  ] },
  prayerCard: { schemaVersion: 1, default: { image: cardWebp }, scheduled: [
    { id: 'ramadan', name: 'رمضان', image: cardWebp, from: '2027-02-18', to: '2027-03-20' }
  ] },
  brandReference: { schemaVersion: 1, rows: [
    { brand: 'Test Brand', company: 'Test Co', tier: 'owner-ruling', source: 'https://example.org/source', checkedAt: '2026-01-01' }
  ] }
}

async function publishKind(kind) {
  serviceAccount('kind-' + kind)
  const fake = install({ current: null })
  const res = respond()
  await handlePublishedSettings({ headers: { authorization: 'Bearer test-token' }, body: { kind, value: PAYLOADS[kind], baseVersion: '' } }, res)
  if (res.out.code !== 200) console.log('recorded calls for ' + kind, JSON.stringify(fake.calls.map(c => c.href.slice(-45))))
  return { out: res.out, doc: fake.settingsDoc(), commit: fake.commit() }
}

for (const kind of Object.keys(PAYLOADS)) {
  test(`the published document for ${kind} carries that kind's normalised payload`, async () => {
    const normalised = validatePublication(kind, PAYLOADS[kind])
    assert.ok(normalised, kind + ' payload must be valid or this test proves nothing')
    const { out, doc, commit } = await publishKind(kind)
    assert.equal(out.code, 200, kind + ' publish must succeed')
    // cardTemplates and profileAssets publish only what is switched on; that filter is part of the contract.
    const expected = kind === 'cardTemplates' ? { ...normalised, templates: normalised.templates.filter(row => row.published) }
      : kind === 'profileAssets' ? { ...normalised, assets: normalised.assets.filter(row => row.enabled) }
      : normalised
    for (const [key, value] of Object.entries(expected)) {
      assert.deepEqual(doc[key], value, kind + ' field ' + key + ' must reach the document as the normaliser produced it')
    }
    assert.equal(doc.version, out.body.version)
    assert.ok(doc.publishedAt, kind + ' document carries publishedAt')
    assert.equal(commit.writes[0].update.name, `${ROOT}/settings/${kind}`)
  })
}

test('cardTemplates publishes only the published template, and profileAssets only the enabled asset', async () => {
  const cards = await publishKind('cardTemplates')
  assert.equal(cards.doc.templates.length, 1, 'an unpublished template must not reach the public document')
  assert.equal(cards.doc.templates[0].id, 'fixture')
  const assets = await publishKind('profileAssets')
  assert.equal(assets.doc.assets.length, 1, 'a disabled asset must not reach the public document')
  assert.equal(assets.doc.assets[0].id, 'studio_avatar-1')
})
