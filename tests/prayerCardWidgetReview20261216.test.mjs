// Ahmed, 16 Dec: Muse reviews and implements herself; Instinct builds and photographs only.
// The prayer card's agreed 1200x498 crop was being re-cropped by `background-size: cover`
// (minaret top cut), the gold bar drew the remaining share while the spec is elapsed, and the
// dashboard preview omitted «غداً» and the live line the home card shows.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const face = read('src/components/PrayerCardFace.jsx')
const css = read('src/index.css')
const admin = read('src/admin/AdminPrayerCard.jsx')
const app = read('src/App.jsx')

test('the prayer photo is never re-cropped: full height, building edge kept, sky extends', () => {
  assert.match(css, /background-size: 100% 100%, auto 100%/)
  assert.match(css, /background-position: center, left center/)
  assert.doesNotMatch(css.match(/\.rf-prayer-body \{[^}]*\}/)[0], /background-size: cover/)
})

test('the gold bar is the elapsed share, in width and in its accessible value', () => {
  assert.match(face, /aria-valuenow=\{prayerProgress\.pct\}/)
  assert.match(face, /width: `\$\{prayerProgress\.pct\}%`/)
  assert.doesNotMatch(face, /100 - prayerProgress\.pct/)
})

test('the dashboard preview carries the day label and the live line like the home card', () => {
  assert.match(admin, /npDay=\{npDay\}/)
  assert.match(admin, /liveLine=\{liveLine\}/)
  assert.match(admin, /prayerDayLabel\(next\.dateKey, todayKey, 'ar'\)/)
  assert.match(admin, /liveLineForDay\(/)
})

test('the app bar does not repeat the app name inside the Pro line', () => {
  assert.match(app, /data-pro-badge="appbar"[^>]*>Pro<\/p>/)
})
