// The vault paragraph used to say, with no qualifier, that vault documents are not uploaded to our servers.
// That is false the moment a person turns the optional encrypted cloud copy on: pushVaultDoc writes the
// sealed document to Firestore, and only cloudEnabled(scope) stands in the way. The wording now states the
// qualifier, and the code below is what makes the sentence true, so the test pins both sides together.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { cloudEnabled, pushVaultDoc } from '../src/utils/vaultCloud.js'

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const ARABIC_QUALIFIER = 'النسخة السحابية المشفرة اختيارية ومقفولة افتراضيًا'
const ENGLISH_QUALIFIER = 'optional and off by default'
const ARABIC_ABSOLUTE = 'مش بنرفعها على خوادمنا'
const ENGLISH_ABSOLUTE = 'not uploaded to our servers'

test('every privacy surface carries the qualifier instead of the absolute denial', () => {
  const arabic = ['src/privacyCopy.js', 'public/privacy.html', 'public/privacy-play.html']
  for (const path of arabic) {
    const text = read(path)
    assert.ok(text.includes(ARABIC_QUALIFIER), `${path}: the cloud copy is not described as optional and off by default`)
    assert.ok(!text.includes(ARABIC_ABSOLUTE), `${path}: the absolute denial is back`)
  }
  const english = ['public/en/privacy.html', 'public/privacy-play-en.html']
  for (const path of english) {
    const text = read(path)
    assert.ok(text.includes(ENGLISH_QUALIFIER), `${path}: the cloud copy is not described as optional and off by default`)
    assert.ok(!text.includes(ENGLISH_ABSOLUTE), `${path}: the absolute denial is back`)
  }
})

test('the cloud copy is off unless the person turns it on, and nothing uploads while it is off', async () => {
  assert.equal(cloudEnabled('someone-else'), false, 'the cloud copy came on by itself')
  const row = { id: 'v_test', createdAt: 1, enc: { iv: 'aXY=', ct: 'Y3Q=' } }
  const result = await pushVaultDoc({ uid: 'someone-else', row })
  assert.deepEqual(result, { ok: false, reason: 'off' }, 'a document went out while the cloud copy was off')
})
