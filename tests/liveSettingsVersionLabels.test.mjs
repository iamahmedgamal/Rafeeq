import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const settings = readFileSync(new URL('../src/admin/AdminLiveSettings.jsx', import.meta.url), 'utf8')
const rowText = readFileSync(new URL('../src/admin/versionRowText.js', import.meta.url), 'utf8')

// The restore confirmation printed the stored publish timestamp and the version id exactly as the database holds them,
// so the last thing a person read before restoring a version was a raw ISO date and a bare UUID. The review stamp did
// the same with its own timestamp. They now read like the versions list on the same screen.
test('the restore confirmation names the version and dates it the way the versions list does', () => {
  assert.equal(/\{review\.publishedAt\}/.test(settings), false, 'the raw publish timestamp is not printed')
  assert.equal(/الإصدار \{review\.restore\}/.test(settings), false, 'the bare version id is not printed as the version name')
  assert.match(settings, /versionPublishedAt\(history\.find\(row=>row\.id===review\.restore\)\?\.publishedAt\|\|review\.publishedAt, lang\)/, 'the publish date comes through the formatter')
  assert.match(settings, /\{at\('معرّف النسخة'\)\} <bdi className="break-all">\{at\(versionIdText\(review\.restore\)\)\}<\/bdi>/, 'the id is labelled the way the versions list labels it')
})

test('the review stamp is a formatted time, not the stored value', () => {
  assert.equal(/\{review\.value\.reviewedAt\}/.test(settings), false, 'the raw review timestamp is not printed')
  assert.match(settings, /versionStamp\(review\.value\.reviewedAt, at\('وقت المراجعة مش مسجّل'\)\)/, 'the review time comes through the formatter with its own missing-value wording')
})

test('one formatter serves every stamp, with the caller naming what is missing', () => {
  assert.match(rowText, /export const versionStamp = \(value, missing = 'الوقت مش مسجّل', lang = 'ar'\) =>/, 'versionStamp takes the missing-value wording')
  assert.match(rowText, /export const versionPublishedAt = \(value, lang = 'ar'\) => versionStamp\(value, 'تاريخ النشر مش مسجّل', lang\)/, 'versionPublishedAt keeps its own wording on top of the same formatter')
})
