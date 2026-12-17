// Three version lists printed the stored publish timestamp exactly as the database holds it. The live-control,
// entitlements, card and profile-asset lists already send theirs through versionPublishedAt; these three were missed.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = name => readFileSync(new URL('../src/admin/' + name, import.meta.url), 'utf8')
const screens = ['AdminSiteContent.jsx', 'AdminAppContent.jsx', 'AdminProfileAssets.jsx']

for (const name of screens) {
  test(`${name} dates a version through the shared label`, () => {
    const src = read(name)
    assert.match(src, /import \{[^}]*versionPublishedAt[^}]*\} from '\.\/versionRowText'/, 'uses the shared formatter')
    assert.equal(/\{row\.publishedAt\}/.test(src), false, 'no raw stamp in the version list')
    assert.equal(/\{review\.publishedAt\}/.test(src), false, 'no raw stamp in the restore review')
    assert.equal(/استرجاع نسخة \$\{row\.publishedAt\}/.test(src), false, 'the restore review title carries a readable date')
  })
}

test('the shared label names a missing stamp instead of printing nothing', () => {
  const src = read('versionRowText.js')
  assert.match(src, /versionPublishedAt = \(value, lang = 'ar'\) => versionStamp\(value, 'تاريخ النشر مش مسجّل', lang\)/)
})
