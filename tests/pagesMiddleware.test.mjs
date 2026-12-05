import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const src = fs.readFileSync('functions/_middleware.js', 'utf8')
test('every generated public page route is allowed by the Pages middleware (no valid route returns 404)', () => {
  const listed = new Set([...src.matchAll(/^\s*"([^"]+)",$/gm)].map(m => m[1]))
  const services = fs.readdirSync('public/services', { withFileTypes: true }).filter(d => d.isDirectory() && fs.existsSync(`public/services/${d.name}/index.html`)).map(d => d.name)
  assert.ok(services.length > 0)
  for (const id of services) assert.ok(listed.has(id), 'missing service page in middleware: ' + id)
  for (const top of ['about', 'help', 'schools', 'services', 'transit']) if (fs.existsSync(`public/${top}/index.html`)) assert.ok(listed.has('/' + top), 'missing /' + top)
  for (const page of ['/privacy', '/privacy-play', '/privacy-play-en', '/delete-account', '/delete-account-play', '/official-sources-play', '/licences']) assert.ok(listed.has(page), page)
})
test('version.json is never intercepted: the static manifest keeps serving', () => {
  assert.ok(!src.includes('android_release') && !src.includes('/version.json'))
})
