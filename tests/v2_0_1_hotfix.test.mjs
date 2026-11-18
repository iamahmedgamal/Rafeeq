import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'

test('no undefined identifiers anywhere in src/api (ESLint no-undef)', () => {
  const r = spawnSync('npx', ['eslint', 'src/**/*.{js,jsx}', 'api/**/*.js'], { encoding: 'utf8', shell: process.platform === 'win32' })
  assert.equal(r.status, 0, r.stdout + r.stderr)
})

test('service worker cache is bumped for V2 and purges 1.7 cache', () => {
  const sw = readFileSync('public/sw.js', 'utf8')
  assert.ok(sw.includes("APP_CACHE = 'rafeeq-v2_000-app'"))
  assert.ok(sw.includes("'rafeeq-v1_700-app'"))
})

test('automation never reports success for unimplemented jobs', () => {
  const api = readFileSync('api/automation.js', 'utf8')
  assert.ok(api.includes("'not_implemented'"))
  assert.ok(!api.includes('(100%)'))
  const ui = readFileSync('src/AdminAutomation.jsx', 'utf8')
  assert.ok(ui.includes("'local_fallback'") && ui.includes('if (!fromServer)'))
})

test('no fabricated testimonials and community promotion needs review', () => {
  const land = readFileSync('src/components/GlobalLandingSections.jsx', 'utf8')
  assert.ok(!land.includes('DEFAULT_TESTIMONIALS'))
  const com = readFileSync('src/AdminCommunity.jsx', 'utf8')
  assert.ok(com.includes("verified: false") && !com.includes('customFaqs'))
})

test('Qibla uses real GPS on demand, not fixed Cairo only', () => {
  const w = readFileSync('src/components/Worship.jsx', 'utf8')
  assert.ok(w.includes('getCurrentPosition') && !w.includes('calcQiblaAngle(30.0444,31.2357)'))
})

test('static SEO pages and sitemap exist', () => {
  const sm = readFileSync('public/sitemap.xml', 'utf8')
  assert.ok(sm.includes('/services/') && sm.includes('/transit/') && (sm.match(/<url>/g) || []).length >= 20)
  const p = readFileSync('public/services/index.html', 'utf8')
  assert.ok(p.includes('rel="canonical"') && p.includes('application/ld+json'))
})

test('Gemini caller discovers models and reports real errors', () => {
  const api = readFileSync('api/ai.js', 'utf8')
  assert.ok(api.includes('discoverGeminiModels') && api.includes('errs.join'))
})
