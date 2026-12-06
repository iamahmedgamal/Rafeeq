import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { TOKENS, installMeta, renderInstallPage, sizeLabel, dateLabel } from '../scripts/install-meta.mjs'

// The install page is the download page: it may only name the build public/version.json publishes.
const version = JSON.parse(fs.readFileSync('public/version.json', 'utf8'))
const page = fs.readFileSync('public/install.html', 'utf8')
const RELEASE = { size: 18726611, publishedAt: '2026-12-05T16:48:00Z' }

test('install page carries placeholders instead of a typed version, size or date', () => {
  for (const token of TOKENS) assert.ok(page.includes(token), 'install.html is missing ' + token)
  const bare = TOKENS.reduce((text, token) => text.split(token).join(''), page)
  assert.doesNotMatch(bare, /\b\d+\.\d+\.\d+\b/, 'a version number is typed into public/install.html')
  assert.doesNotMatch(bare, /ميجابايت/, 'a file size is typed into public/install.html')
  assert.doesNotMatch(bare, /ديسمبر|يناير|فبراير|مارس|أبريل|مايو|يونيو|يوليو|أغسطس|سبتمبر|أكتوبر|نوفمبر/, 'a release date is typed into public/install.html')
})

test('the steps point at the button on this page, not at a page the reader is not on', () => {
  const steps = page.slice(page.indexOf('<h2>الخطوات</h2>'), page.indexOf('</ol>'))
  assert.ok(steps.includes('<li>'), 'the steps section was not found')
  assert.match(steps, /فوق/, 'no step tells the reader the download button is above the steps')
  assert.doesNotMatch(steps, /الصفحة الرئيسية/, 'a step sends the reader to the home page for a button that is on this page')
  assert.match(steps, /حمّل رفيق/, 'the step does not name the button that is actually on the page')
})

test('rendering names the version and the download URL that version.json publishes', () => {
  const html = renderInstallPage(page, installMeta({ version: version.version, apkUrl: version.apkUrl, release: RELEASE }))
  assert.ok(html.includes(`href="${version.apkUrl}"`), 'download button does not point at version.json apkUrl')
  assert.ok(html.includes(`الإصدار ${version.version}`), 'meta line does not name the version.json version')
  assert.ok(html.includes(`حمّل رفيق ${version.version}`), 'button label does not name the version.json version')
  assert.ok(html.includes(sizeLabel(RELEASE.size)) && html.includes(dateLabel(RELEASE.publishedAt)))
  assert.doesNotMatch(html, /<!--APK_/, 'a placeholder survived rendering')
})

test('a missing release leaves the size and date out instead of inventing them', () => {
  const meta = installMeta({ version: version.version, apkUrl: version.apkUrl, release: null })
  assert.equal(meta.meta, `الإصدار ${version.version}`)
  assert.equal(meta.label, `حمّل رفيق ${version.version}`)
  assert.equal(meta.sizeNote, '')
  assert.equal(meta.url, version.apkUrl)
})

test('a version.json without a version or a URL fails loudly', () => {
  assert.throws(() => installMeta({ version: '', apkUrl: version.apkUrl }), /version and apkUrl/)
  assert.throws(() => installMeta({ version: version.version }), /version and apkUrl/)
})

test('the built install page, when a build is present, agrees with version.json', () => {
  const dist = 'dist/install.html'
  if (!fs.existsSync(dist)) return
  const html = fs.readFileSync(dist, 'utf8')
  assert.ok(html.includes(`href="${version.apkUrl}"`), 'built page points somewhere other than version.json apkUrl')
  assert.ok(html.includes(`الإصدار ${version.version}`), 'built page names a version other than version.json')
  assert.doesNotMatch(html, /<!--APK_/, 'built page still carries a placeholder')
})
