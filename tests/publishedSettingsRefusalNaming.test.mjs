// A refusal that does not say which field it refused tells a person no and hides why. Every kind the
// publish route accepts must name the field when it refuses, and validatePublication's own contract
// (value or null) stays exactly as it was, because the app and the older tests depend on it.
import test from 'node:test'
import assert from 'node:assert/strict'
const { validatePublication, publicationProblem } = await import('../server/_publishedSettings.js')

const OLD_GENERIC = 'راجع الحقول والحدود قبل النشر.'
const good = {
  brand: 'Bepanthen', company: 'Bayer Consumer Health (Germany)', tier: 'israeli-registered-subsidiary',
  source: 'https://www.bepanthen.com/', checkedAt: '2026-12-01', note: 'مراجعة',
}
const clearRow = {
  brand: 'Juhayna', company: 'Juhayna Food Industries (Egypt)', tier: 'egypt-local-verified',
  source: 'https://juhayna.com/', checkedAt: '2026-12-01',
  note: 'شركة مصرية حسب موقع الشركة، ومش على قائمة BDS ولا في تقارير المقاطعة المعتمدة عندنا.',
}
const brandRef = rows => ({ schemaVersion: 1, rows })
const cases = [
  ['brandReference', brandRef([{ ...good, tier: 'bds-unknown-tier' }]), ['tier', 'الصف رقم 1']],
  ['brandReference', brandRef([{ ...good, source: 'http://example.com/x' }]), ['source']],
  ['brandReference', brandRef([{ ...good, company: '' }]), ['company']],
  ['brandReference', brandRef([{ ...clearRow, note: 'قصير' }]), ['note', '30']],
  ['brandReference', brandRef([good, { ...good, company: 'Bayer (Germany)' }]), ['مكررة']],
  ['brandReference', brandRef([{ ...good, checkedAt: '2099-01-01' }]), ['checkedAt']],
  ['entitlements', { schemaVersion: 1, proDocuments: 500 }, ['proDocuments', '50']],
  ['productCriteria', { required: ['source'] }, ['campaign']],
  ['productCriteria', { required: ['campaign', 'notADimension'] }, ['notADimension']],
  ['profileAssets', { schemaVersion: 1, assets: [{ id: 'bad id', name: 'x', kind: 'avatar', access: 'free', image: {} }] }, ['id']],
  ['cardTemplates', { schemaVersion: 1, templates: [{ id: 'card-1', title: 'عنوان', body: 'نص', source: 'https://rafeeq.example/x', palette: 'no-such-palette' }] }, ['palette']],
  ['liveControl', { schemaVersion: 2 }, ['schemaVersion']],
  ['prayerCard', { schemaVersion: 1, default: { preset: 'no-such-preset' } }, ['preset', 'no-such-preset']],
  ['prayerCard', { schemaVersion: 1, default: { preset: 'nile-dusk' } }, ['لسه ما وصلتش']],
]

for (const [kind, payload, expected] of cases) {
  test(`${kind}: refusal names the field`, () => {
    assert.equal(validatePublication(kind, payload), null, 'the validator still refuses this payload')
    const message = publicationProblem(kind, payload)
    assert.ok(message.startsWith('مفيش نشر:'), `message keeps the app's voice: ${message}`)
    assert.notEqual(message, OLD_GENERIC)
    assert.ok(message.length > 20, 'message says something')
    for (const token of expected) assert.ok(message.includes(token), `message names ${token}: ${message}`)
  })
}

test('the old generic refusal is gone from the route', async () => {
  const fs = await import('node:fs')
  const source = fs.readFileSync(new URL('../server/_publishedSettings.js', import.meta.url), 'utf8')
  assert.ok(!source.includes(OLD_GENERIC), 'the unnamed refusal string no longer exists')
  assert.ok(source.includes('publicationProblem(kind,input)'), 'the 400 response asks for the named refusal')
})

test('every kind names a field, never just the document', () => {
  const payloads = {
    brandReference: brandRef([{ ...good, tier: 'nope' }]),
    entitlements: { schemaVersion: 1, freeChildren: 99 },
    productCriteria: { required: [] },
    profileAssets: { schemaVersion: 1, assets: [{ id: 'x' }] },
    cardTemplates: { schemaVersion: 1, templates: [{ id: 'X' }] },
    liveControl: { schemaVersion: 9 },
  }
  for (const [kind, payload] of Object.entries(payloads)) {
    assert.equal(validatePublication(kind, payload), null, kind)
    const message = publicationProblem(kind, payload)
    assert.ok(/[a-zA-Z]{2,}/.test(message), `${kind} names a field in the form's own spelling: ${message}`)
  }
})
