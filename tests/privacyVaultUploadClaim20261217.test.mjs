// The vault paragraph used to deny, with no qualifier, that vault documents are uploaded to our servers.
// That is false the moment a person turns the optional encrypted cloud copy on: pushVaultDoc writes the
// sealed document to Firestore, and only cloudEnabled(scope) stands in the way. Every surface now states
// the qualifier, and the code below is what makes the sentence true, so the test pins both sides together.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { cloudEnabled, pushVaultDoc } from '../src/utils/vaultCloud.js'

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')

// The claim in the words the surfaces use: "we do not upload them" followed by the exception, or the
// copy described as optional and off by default.
const ARABIC_QUALIFIERS = [/مش بنرفعها على خوادمنا إلا/, /مش بتترفع على خوادمنا إلا/, /اختيارية ومقفولة افتراضيًا/]
// A denial is any of these phrases with no «إلا»/"unless" close behind it, wherever it appears on the page.
const ARABIC_DENIALS = [/(?:مش بنرفعها|مش بتترفع|مش بيترفع)(?![\s\S]{0,60}إلا)/]
const ENGLISH_QUALIFIERS = [/unless you turn on/i, /off by default/i]
const ENGLISH_DENIALS = [/not uploaded(?![\s\S]{0,40}unless)/i]

const ARABIC_SURFACES = [
  'src/privacyCopy.js', 'public/privacy.html', 'public/privacy-play.html',
  'public/help/index.html', 'public/install.html', 'src/utils/homeProfileI18n.js',
]
const ENGLISH_SURFACES = [
  'public/en/privacy.html', 'public/privacy-play-en.html',
  'public/en/help/index.html', 'public/en/install.html',
]

test('every privacy surface carries the qualifier instead of the absolute denial', () => {
  for (const path of ARABIC_SURFACES) {
    const text = read(path)
    assert.ok(ARABIC_QUALIFIERS.some(pattern => pattern.test(text)), `${path}: the cloud copy is not described with its exception`)
    for (const pattern of ARABIC_DENIALS) assert.ok(!pattern.test(text), `${path}: the absolute denial is back (${pattern})`)
  }
  for (const path of ENGLISH_SURFACES) {
    const text = read(path)
    assert.ok(ENGLISH_QUALIFIERS.some(pattern => pattern.test(text)), `${path}: the cloud copy is not described with its exception`)
    for (const pattern of ENGLISH_DENIALS) assert.ok(!pattern.test(text), `${path}: the absolute denial is back (${pattern})`)
  }
})

test('the cloud copy is off unless the person turns it on, and nothing uploads while it is off', async () => {
  assert.equal(cloudEnabled('someone-else'), false, 'the cloud copy came on by itself')
  const row = { id: 'v_test', createdAt: 1, enc: { iv: 'aXY=', ct: 'Y3Q=' } }
  const result = await pushVaultDoc({ uid: 'someone-else', row })
  assert.deepEqual(result, { ok: false, reason: 'off' }, 'a document went out while the cloud copy was off')
})
