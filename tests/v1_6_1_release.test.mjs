import test from 'node:test'
import { REL, SW_CACHE } from './_release.mjs'
import assert from 'node:assert/strict'
import {tagOf} from './helpers/jsxTag.mjs'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const CACHE_NAME = `rafeeq-v${JSON.parse(fs.readFileSync('public/version.json', 'utf8')).version.split('.')[0]}_${JSON.parse(fs.readFileSync('public/version.json', 'utf8')).build}-app`

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = p => fs.readFileSync(path.join(root, p), 'utf8')

test('V1.6.1 release metadata is aligned across package, lockfile, updater and public manifest', () => {
  const pkg = JSON.parse(read('package.json'))
  const lock = JSON.parse(read('package-lock.json'))
  const ver = JSON.parse(read('public/version.json'))
  const updater = read('src/utils/updater.js')
  assert.equal(pkg.version, REL.version)
  assert.equal(lock.version, REL.version)
  assert.equal(lock.packages[''].version, REL.version)
  assert.equal(ver.version, REL.version)
  assert.equal(ver.build, REL.build)
  assert.ok(updater.includes(`|| '${REL.version}'`))
  assert.ok(updater.includes(`|| ${REL.build}`))
})

test('brand themes use valid RGB triplets for Tailwind alpha color utilities', () => {
  const css = read('src/index.css')
  for (const theme of ['emerald_calm', 'nile_mist', 'warm_night']) {
    const block = css.match(new RegExp('\\[data-theme="' + theme + '"\\]\\s*\\{([^}]+)\\}'))
    assert.ok(block, theme + ' theme exists')
    assert.match(block[1], /--c-brand:\s*\d+\s+\d+\s+\d+/)
    assert.match(block[1], /--c-nile:\s*\d+\s+\d+\s+\d+/)
    assert.match(block[1], /--c-paper:\s*\d+\s+\d+\s+\d+/)
  }
})

test('public landing page and Admin console are wired to the refined responsive design hooks', () => {
  const app = read('src/RafeeqRoot.jsx')
  const admin = read('src/Admin.jsx')
  const css = read('src/index.css')
  const site = read('src/site/SiteLanding.jsx')
  const landing = tagOf(app, 'SiteLanding')
  assert.ok(landing.includes('{...props}'), 'the landing still receives its props')
  assert.ok(landing.trim().endsWith('/>'), 'the landing still closes itself')
  assert.match(site, /className="rs-site"/)
  assert.match(site, /className="rs-nav"/)
  assert.match(site, /className="rs-hero"/)
  assert.match(admin, /rf-admin-shell/)
  assert.match(admin, /rf-admin-sidebar/)
  assert.match(admin, /rf-admin-main/)
  assert.match(read('src/admin/AdminNavigation.jsx'), /aria-current=\{on\s*\?\s*'page'\s*:\s*undefined\}/)
  assert.match(read('src/site/site.css'), /@media \(min-width: 1024px\)[\s\S]*\.rs-hero-art/)
})

test('Mushaf cache and Adhan scheduling/audio configuration remain present and unchanged in behavior', () => {
  const sw = read('public/sw.js')
  const mushaf = read('src/utils/mushafCache.js')
  const prefs = read('src/utils/notificationPrefs.js')
  assert.match(sw, /rafeeq-mushaf-v12_1/)
  assert.ok(sw.includes(CACHE_NAME), 'the app cache name tracks the release')
  assert.match(mushaf, /MUSHAF_CACHE_NAME/)
  assert.match(prefs, /export async function scheduleWorshipNotifications/)
  assert.match(prefs, /adhanChannelFor/)
  assert.doesNotMatch(prefs, /streamUrl|islamcan/i) // adhan stream removed 05/12/2026
  // Ahmed, 05/12/2026: no adhan ships. The three files are gone and the five prayer alert voices stay.
  for (const file of ['public/audio/adhan_cairo.mp3','public/audio/adhan_makkah.mp3','public/audio/adhan_husary.mp3']) {
    assert.ok(!fs.existsSync(path.join(root, file)), file + ' is removed')
  }
  for (const k of ['fajr','dhuhr','asr','maghrib','isha']) assert.ok(fs.statSync(path.join(root, `public/audio/prayer_${k}.mp3`)).size > 1000, k)
})
