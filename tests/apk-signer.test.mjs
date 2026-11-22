import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

const approved = '8bb2c35b779b56aa6c1957831ab12ed11aef40865dfeb79294f942cdb3d53c73'
const sha1 = 'fc790653ba1e689929a06676451015fa5c0f8533'
const other = 'a'.repeat(64)
const certificate = (signer, digest = approved) => `${signer} certificate SHA-256 digest: ${digest}`

function verify(t, output, { toolStatus = 0, apkExists = true } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'rafeeq-apk-signer-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const tool = join(dir, 'apksigner')
  const pin = join(dir, 'approved.sha256')
  const apk = join(dir, 'app.apk')
  writeFileSync(pin, `${approved}\n`)
  if (apkExists) writeFileSync(apk, 'fixture')
  writeFileSync(tool, '#!/usr/bin/env bash\nprintf "%s\\n" "$CERT_OUTPUT"\nexit "$TOOL_STATUS"\n')
  chmodSync(tool, 0o700)
  return spawnSync('bash', ['scripts/verify-apk-signer.sh', tool, pin, apk], {
    env: { ...process.env, CERT_OUTPUT: output, TOOL_STATUS: String(toolStatus) },
    encoding: 'utf8',
  })
}

test('accepts the legacy apksigner output and prints both certificate fingerprints', t => {
  const result = verify(t, `${certificate('Signer #1')}\nSigner #1 certificate SHA-1 digest: ${sha1}`)
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, new RegExp(`Built APK signer SHA-256: ${approved}`))
  assert.match(result.stdout, new RegExp(`Built APK signer SHA-1: ${sha1}`))
})

test('accepts scheme-prefixed digests, normalizes whitespace and ignores a separate source stamp', t => {
  const formatted = approved.toUpperCase().match(/../g).join(':')
  const result = verify(t, [
    `\t${certificate('V2 Signer:', formatted)} \r`,
    certificate('V3.0 Signer:'),
    certificate('Source Stamp Signer:', other),
  ].join('\n'))
  assert.equal(result.status, 0, result.stderr)
})

test('rejects an unapproved signer even when another scheme uses the approved signer', t => {
  const result = verify(t, [certificate('V2 Signer:'), certificate('V3.1 Signer:', other)].join('\n'))
  assert.equal(result.status, 1)
  assert.match(result.stderr, /certificate is not approved/)
})

test('rejects source-stamp-only and malformed fingerprints', t => {
  const stamp = verify(t, certificate('Source Stamp Signer:'))
  assert.equal(stamp.status, 1)
  assert.match(stamp.stderr, /no recognized SHA-256/)
  const malformed = verify(t, [certificate('V2 Signer:'), certificate('V3.0 Signer:', '123')].join('\n'))
  assert.equal(malformed.status, 1)
  assert.match(malformed.stderr, /malformed SHA-256/)
})

test('rejects a failed cryptographic verification and a missing APK separately', t => {
  const unsigned = verify(t, certificate('V2 Signer:'), { toolStatus: 1 })
  assert.equal(unsigned.status, 1)
  assert.match(unsigned.stderr, /Could not verify/)
  const missing = verify(t, '', { apkExists: false })
  assert.equal(missing.status, 1)
  assert.match(missing.stderr, /APK file is missing/)
})

test('Android publishing requires the signed upgrade output even though the private APK is uploaded earlier', () => {
  const workflow=readFileSync('.github/workflows/android-apk.yml','utf8')
  assert.match(workflow,/signed_release: \$\{\{ steps\.upgrade\.outputs\.verified \}\}/)
  assert.ok(workflow.indexOf('Upload verified beta APK') < workflow.indexOf('Boot Android emulator'))
  assert.ok(workflow.indexOf('Boot Android emulator') < workflow.indexOf('id: upgrade'))
  assert.match(workflow,/verify-release-evidence\.mjs run/); assert.match(workflow,/verify-release-evidence\.mjs native/)
})
