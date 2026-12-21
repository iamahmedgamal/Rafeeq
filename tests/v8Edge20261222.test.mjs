// Ahmed's v8 patch (Gemini, 22 Dec), four items, checked the way each one can actually be checked.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const read = rel => readFileSync(new URL('../' + rel, import.meta.url), 'utf8')
const { guestKeyFromReq } = await import('../api/ai.js')

// Muse #20: the guest key must come from an address the caller cannot choose.
test('the guest key follows the Cloudflare header only when Cloudflare supplied the request', () => {
  const cfReq = { cf: { colo: 'CAI' }, headers: { 'cf-connecting-ip': '203.0.113.9', 'x-forwarded-for': '1.1.1.1' } }
  assert.equal(guestKeyFromReq(cfReq), guestKeyFromReq({ ...cfReq, headers: { 'cf-connecting-ip': '203.0.113.9' } }), 'same address, same key')
  assert.notEqual(guestKeyFromReq(cfReq), guestKeyFromReq({ ...cfReq, headers: { 'cf-connecting-ip': '203.0.113.10' } }))
  // No req.cf means no Cloudflare, so a cf-connecting-ip the caller wrote is ignored: two requests carrying two
  // different spoofed values from one real address must land on one key.
  const spoofA = { headers: { 'cf-connecting-ip': '10.0.0.1', 'x-forwarded-for': '198.51.100.7' } }
  const spoofB = { headers: { 'cf-connecting-ip': '10.0.0.2', 'x-forwarded-for': '198.51.100.7' } }
  assert.equal(guestKeyFromReq(spoofA), guestKeyFromReq(spoofB), 'a client-written cf-connecting-ip must not pick the key')
  assert.notEqual(guestKeyFromReq(spoofA), guestKeyFromReq({ headers: { 'x-forwarded-for': '198.51.100.8' } }))
})

// Muse #6: the send is recorded server-side, and the row has the shape the rest of the collection has.
test('notify records its own send in the audit log, after the send, with a timestamp', () => {
  const src = read('api/notify.js')
  const send = src.indexOf('const { sent, dead } = await sendBatch')
  const audit = src.indexOf('/auditLog`')
  assert.ok(send > 0 && audit > send, 'the audit row is written after the batch was sent')
  const block = src.slice(audit - 200, audit + 900)
  assert.match(block, /by: \{ stringValue/, 'the actor is recorded')
  assert.match(block, /action: \{ stringValue/, 'the kind of send is recorded')
  assert.match(block, /dead=\$\{dead\.length\}/, 'the dead tokens are recorded')
  // AdminHealth orders auditLog by ts; a second integer ts in that collection breaks the order.
  assert.match(block, /ts: \{ timestampValue/, 'ts is a timestamp, like every other audit row')
  assert.doesNotMatch(block, /ts: \{ integerValue/)
})

// Muse #7 is NOT armed on purpose. The gate is right, but a rule that references resource.data.scheduledForMs
// cannot be proven for a list query that does not filter on it, and the inbox reads messages with only `to`/`kind`
// (src/utils/inboxAnnouncements.js), so deploying it would refuse the whole read - immediate messages included.
// It goes back in one coordinated change: backfill scheduledForMs: 0, constrain both queries, then a real read test.
test('the messages rule is not armed with the scheduled gate until the inbox queries carry it', () => {
  const rules = read('firestore.rules')
  const start = rules.indexOf('match /messages/{id}')
  const block = rules.slice(start, rules.indexOf('match /fcmTokens', start))
  assert.doesNotMatch(block, /scheduledForMs/, 'the gate is armed again: check the inbox queries first')
  assert.match(block, /allow create: if can\('outbound'\)/)
  const inbox = read('src/utils/inboxAnnouncements.js')
  assert.doesNotMatch(inbox, /where\('scheduledForMs'/, 'if the queries now carry the filter, the rule can go back in')
})

// Muse #39: the Play APK is named with the number it really carries. The block is run, not read: the workflow reads
// playVersionCode out of app/build.gradle.kts and the Play build is that plus one.
test('the Play APK file name carries playVersionCode + 1, and the website name is untouched', () => {
  const dir = mkdtempSync(join(tmpdir(), 'rafeeq-play-'))
  const gradle = join(dir, 'app.build.gradle.kts')
  writeFileSync(gradle, 'versionName = "2.13.0"\nplayVersionCode = 464\n')
  const snippet = readFileSync(new URL('../.github/workflows/native-android-release.yml', import.meta.url), 'utf8')
  const start = snippet.indexOf('          version=$(grep -o')
  const end = snippet.indexOf('          out="$RUNNER_TEMP/rafeeq-native-${version}-build${build}${suffix}.apk"')
  assert.ok(start > 0 && end > start, 'the naming block is found')
  const body = snippet.slice(start, end)
  const run = variant => execFileSync('bash', ['-c', `set -e\napp=${gradle}\nRUNNER_TEMP=${dir}\nVARIANT=${variant}\n${body.replace(/app\/build\.gradle\.kts/g, gradle)}\nprintf '%s' "$build$suffix"`], { encoding: 'utf8' })
  assert.equal(run('play'), '465-play', 'the Play name says the versionCode the APK carries')
  assert.equal(run('website'), '464', 'the site build keeps its own number')
})
