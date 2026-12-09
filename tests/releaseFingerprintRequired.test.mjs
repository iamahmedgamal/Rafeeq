// A release record without the fingerprint the published APK already has is a release no device can verify, so the
// save refuses it. This calls the real refusal function the form calls, with the same shape the screen passes in.
import test from 'node:test'
import assert from 'node:assert/strict'
import { releaseFormError } from '../src/admin/releaseMetrics.js'

const SHA = 'e53bd6235e2e5c23643dcec575d48795774d22200405ec1fc4092a597bec07a2'
const form = over => ({
  latestVersion: '2.10.56', latestBuild: '398', apkUrl: 'https://github.com/iamahmedgamal/Rafeeq-eg/releases/download/v2.10.56/rafeeq.apk',
  apkSha256: '', updateMode: 'optional', minSupportedBuild: '', showWhatsNew: true, releaseNotesAr: '', releaseNotesEn: '', ...over
})
const published = over => ({ state: 'ready', build: 398, apkSha256: SHA, ...over })

test('an empty fingerprint is refused while the published release has one', () => {
  const error = releaseFormError(form({}), published({}))
  assert.match(error, /بصمة/, 'the refusal does not name the fingerprint')
  assert.match(error, /قراءة من الإصدار المنشور/, 'the refusal does not name the action that fixes it')
  assert.doesNotMatch(error, /بناء المسودة/, 'a fingerprint refusal was reported as a build mismatch')
})

test('the same form with the published fingerprint is accepted', () => {
  assert.equal(releaseFormError(form({ apkSha256: SHA }), published({})), '')
})

test('a published release with no fingerprint does not demand one', () => {
  assert.equal(releaseFormError(form({}), published({ apkSha256: '' })), '')
  assert.equal(releaseFormError(form({}), published({ apkSha256: undefined })), '')
})

test('a fingerprint of the wrong shape is still its own refusal', () => {
  assert.match(releaseFormError(form({ apkSha256: 'abc' }), published({})), /64 خانة/)
})

test('an unread published release is refused before the fingerprint is looked at', () => {
  assert.match(releaseFormError(form({}), { state: 'failed', build: null, apkSha256: SHA }), /الحفظ متوقف لحد ما يتقرا الإصدار المنشور/)
})
