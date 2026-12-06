import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { webBuildStamp, webVersionJson } from '../scripts/web-build-stamp.mjs'

const base = { version: '2.10.55', build: 397, apkUrl: 'https://example.test/app.apk', bundleUrl: '', notes: 'ملاحظات' }
const now = new Date('2026-12-06T05:30:00.000Z')

// The host answered 2.10.55 / 397 before and after a deploy that changed the code, which tells a reader that nothing
// shipped. The served copy now names the commit it was built from.
test('the served version.json names the commit and the build time', () => {
  const out = webVersionJson(base, { version: '2.10.55', build: 397, sha: 'a'.repeat(40) }, now)
  assert.equal(out.webSha, 'a'.repeat(40))
  assert.equal(out.webBuiltAt, '2026-12-06T05:30:00.000Z')
})

test('the release version, the build number and the notes are left exactly as they were', () => {
  const out = webVersionJson(base, { version: '2.10.55', build: 397, sha: 'b'.repeat(40) }, now)
  assert.equal(out.version, base.version)
  assert.equal(out.build, base.build, 'the in-app update check compares this with the installed build')
  assert.equal(out.apkUrl, base.apkUrl)
  assert.equal(out.notes, base.notes)
})

test('a build with no commit still stamps its time, so two deploys never answer the same', () => {
  const first = webVersionJson(base, { version: '2.10.55', build: 397, sha: '' }, new Date('2026-12-06T05:30:00.000Z'))
  const second = webVersionJson(base, { version: '2.10.55', build: 397, sha: '' }, new Date('2026-12-06T06:30:00.000Z'))
  assert.equal(first.webSha, '')
  assert.notEqual(first.webBuiltAt, second.webBuiltAt)
})

test('the plugin rewrites the copy the host serves, and never the source file', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'webstamp-'))
  fs.mkdirSync(path.join(root, 'dist'))
  fs.writeFileSync(path.join(root, 'dist', 'version.json'), JSON.stringify(base))
  const plugin = webBuildStamp({ defaults: base, webBuild: { version: '2.10.55', build: 397, sha: 'c'.repeat(40) }, root })
  assert.equal(plugin.name, 'rafeeq-web-build-stamp')
  plugin.closeBundle()
  const written = JSON.parse(fs.readFileSync(path.join(root, 'dist', 'version.json'), 'utf8'))
  assert.equal(written.webSha, 'c'.repeat(40))
  assert.equal(written.build, 397)
  assert.ok(!fs.existsSync(path.join(root, 'public', 'version.json')), 'the source file is not touched')
  fs.rmSync(root, { recursive: true, force: true })
})

test('a build with no version.json in dist is left alone rather than inventing one', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'webstamp-'))
  fs.mkdirSync(path.join(root, 'dist'))
  webBuildStamp({ defaults: base, webBuild: { version: '2.10.55', build: 397, sha: '' }, root }).closeBundle()
  assert.ok(!fs.existsSync(path.join(root, 'dist', 'version.json')))
  fs.rmSync(root, { recursive: true, force: true })
})

test('the build runs the stamp, and the Cloudflare build names its commit too', () => {
  const cfg = fs.readFileSync(new URL('../vite.config.js', import.meta.url), 'utf8')
  assert.ok(cfg.includes('webBuildStampPlugin'), 'the stamp is in the build plugins, so every build runs it')
  assert.ok(cfg.includes('CF_PAGES_COMMIT_SHA'), 'not only Vercel names a commit')
  const source = fs.readFileSync(new URL('../public/version.json', import.meta.url), 'utf8')
  assert.ok(!source.includes('webSha'), 'the source file stays clean: the stamp only exists in the build output')
})
