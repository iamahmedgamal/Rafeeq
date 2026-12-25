// The Account deletion screen printed the server's Arabic refusal inside an English interface. The server now sends a
// code beside the text, and the client translates the code; the server's words are only for the Arabic interface.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { serverErrorText, SERVER_ERROR_CODES, errorText, userFacing } from '../src/admin/serverErrorText.js'

const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8')
const ARABIC = /[\u0600-\u06FF]/

test('every code an English screen can show is free of Arabic', () => {
  for (const code of SERVER_ERROR_CODES) {
    const en = serverErrorText('en', code)
    assert.ok(en && !ARABIC.test(en), `the English text for ${code} carries Arabic: ${en}`)
  }
  // An unknown code is a normal case: an older client meets a newer server. It still must not print Arabic in English.
  assert.ok(!ARABIC.test(serverErrorText('en', 'a_code_that_does_not_exist')))
})

test('the server text is still shown to an Arabic screen', () => {
  assert.ok(ARABIC.test(serverErrorText('ar', 'service_unavailable')))
  // An older server sends no code at all; the Arabic interface keeps its words, the English one does not.
  assert.equal(serverErrorText('ar', undefined, 'نص قديم'), 'نص قديم')
  assert.ok(!ARABIC.test(serverErrorText('en', undefined, 'نص قديم')))
})

// 25 Dec 2026: the guard read api/account.js only, so 29 codes the rest of the server sent had no entry at all and
// reached an English screen as the generic line. It now reads every file in api/ and server/. A literal that is the
// start of a concatenation ('cron_' + reason) is skipped: the finished code is what the client receives, and those
// (cron_header_missing, cron_secret_mismatch) are in the map.
test('every code the server sends has a translation', () => {
  const files = [...fs.readdirSync(new URL('../api/', import.meta.url)).filter(f => f.endsWith('.js')).map(f => 'api/' + f),
    ...fs.readdirSync(new URL('../server/', import.meta.url)).filter(f => f.endsWith('.js')).map(f => 'server/' + f)]
  const sent = new Set()
  for (const f of files) {
    const src = read(f)
    for (const m of src.matchAll(/(?<![A-Za-z_])code:\s*'([a-z][a-z0-9_]*)'(\s*\+)?/g)) if (!m[2]) sent.add(m[1])
  }
  assert.ok(sent.size > 50, 'the scan found too few codes to trust: ' + sent.size)
  const missing = [...sent].filter(c => !SERVER_ERROR_CODES.includes(c))
  assert.deepEqual(missing, [], 'codes sent with no translation: ' + missing.join(', '))
})

test('the deletion queue reads the code, not the server words', () => {
  const src = read('src/admin/AdminDeletionQueue.jsx')
  assert.match(src, /serverErrorText\(lang, r\.code, r\.error\)/, 'the queue must translate the code')
  assert.ok(!/setError\(r\.error \|\|/.test(src), 'the queue must not print the server text directly')
})

test('a client exception never prints its own words in an English screen', () => {
  const firebaseLike = new Error('Missing or insufficient permissions.')
  const ar = errorText('ar', firebaseLike, 'تعذر الحفظ.')
  const en = errorText('en', firebaseLike, 'تعذر الحفظ.')
  assert.equal(ar, 'تعذر الحفظ.')
  assert.ok(!ARABIC.test(en), 'the English screen printed Arabic: ' + en)
  assert.notEqual(en, 'Missing or insufficient permissions.')
})

test('text this app wrote for a person is kept', () => {
  const ours = userFacing('التشغيل والأجرة لازم يتطابقوا')
  assert.equal(errorText('en', ours, 'تعذر الحفظ.'), 'التشغيل والأجرة لازم يتطابقوا')
})

test('a validator key is translated, an unknown message is replaced', () => {
  const at = m => (m === 'التشغيل مطلوب' ? 'The journey is required' : m)
  assert.equal(errorText('en', new Error('التشغيل مطلوب'), 'تعذر.', at), 'The journey is required')
  assert.equal(errorText('en', new Error('Firebase: permission denied'), 'تعذر.', at), 'The request failed')
  assert.equal(errorText('ar', new Error('Firebase: permission denied'), 'تعذر.', at), 'تعذر.')
})
