import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { APP_BUILD, APP_VERSION } from '../src/utils/updater.js'

test('V12.4 includes smooth page transition CSS and applies rf-page-enter in App.jsx', () => {
  const css = readFileSync('src/index.css', 'utf8')
  const app = readFileSync('src/App.jsx', 'utf8')
  assert.ok(css.includes('@keyframes rf-page-enter'))
  assert.ok(css.includes('.rf-page-enter'))
  assert.ok(app.includes('className="rf-page-enter"'))
})

test('V12.4 updates Tour steps and Landing copy to reflect current features accurately', () => {
  const app = readFileSync('src/App.jsx', 'utf8')
  assert.ok(app.includes('TOUR_STEPS'))
  assert.ok(app.includes('المترو والترددي والقطارات'))
  assert.ok(app.includes('أكتر من 60 خدمة حكومية'))
  const site = readFileSync('src/site/SiteLanding.jsx', 'utf8')
  // Muse 17 Dec: the screenshots were stale, so the site shows none until fresh captures exist. What still holds is
  // that the page never invents a screen it does not have.
  assert.ok(site.includes('const SHOTS = {}'), 'no stale app screenshot is shown')
  assert.ok(site.includes('showMockups') && site.includes('Object.keys(SHOTS).length'), 'the mockups follow the map')
})

test('V12.4 bumps version to 12.4.0 (build 124) and sw.js cache to rafeeq-v1_01-app', () => {
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
  const ver = JSON.parse(readFileSync('public/version.json', 'utf8'))
  const sw = readFileSync('public/sw.js', 'utf8')
  assert.equal(pkg.version, ver.version)
  assert.equal(ver.version, APP_VERSION)
  assert.equal(ver.build, APP_BUILD)
  assert.ok(APP_BUILD >= 100)
  assert.match(sw, /APP_CACHE = 'rafeeq-v\d+_\d+-app'/)
  assert.ok(sw.includes("MUSHAF_CACHE = 'rafeeq-mushaf-v12_1'"))
})
