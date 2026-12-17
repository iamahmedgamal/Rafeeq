// The owner's bar: a neutral user finds nothing empty, nothing fake, and no false zero. Three things on this screen
// broke that bar on 2026-12-12, and each one is pinned here.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const overview = () => fs.readFileSync(new URL('../src/admin/AdminOverview.jsx', import.meta.url), 'utf8')
const presence = () => fs.readFileSync(new URL('../src/admin/ManualPresence.jsx', import.meta.url), 'utf8')

// The per-day series counts production rows only, and no event row carries an environment yet: the app builds in
// people's hands were compiled before the write path stamped it. A zero there would read as «nobody used the app».
test('the chart says clean counting has not started instead of printing a bare zero', () => {
  const src = overview()
  assert.ok(src.includes('const prodCountingStarted = !summary || !Number.isFinite(summary.eventsProd) || summary.eventsProd > 0'))
  assert.ok(src.includes("at('العدّ النضيف لسه ما بدأش')"))
  assert.ok(src.includes('حدث مسجّل من كل البيئات — الرقم ده مش نضيف وفيه المتصفح والتجارب'))
  assert.ok(src.includes('العدّ النضيف بيبدأ مع أول بناء للتطبيق بيختم'))
  // The all-environment figure is what gets drawn while the clean one is empty.
  assert.ok(src.includes('fmtNum(prodCountingStarted ? chartTotal : (summary?.eventsTotal ?? null), lang)'))
})

test('the first-opens tile names the state, and the all-environment figure carries its label', () => {
  const src = overview()
  assert.ok(src.includes("summary.installsProd > 0 ? fmtNum(summary.installsProd) : at('لسه ما بدأش')"))
  assert.ok(src.includes('مفيش أول فتح مسجّل بيئة إنتاجه لحد الآن. كل البيئات: {all}'))
  assert.ok(src.includes('(مش نضيف، فيه المتصفح والتجارب)'))
})

// A click metric whose own note says logging stopped on 04/12 is a dead number on the screen, not a zero.
test('the stopped download-click row is gone with its note', () => {
  const src = overview()
  assert.equal(src.includes('نقرات تحميل من الموقع'), false)
  assert.equal(src.includes('download-click-note'), false)
  assert.equal(src.includes('DOWNLOAD_CLICK_NOTE'), false)
  assert.equal(src.includes('countSince('), false)
})

// An empty presence card with a paragraph under it is a card that says nothing.
test('the presence card hides itself when the read lands with nobody present', () => {
  const src = presence()
  assert.ok(src.includes("if(result.state==='ready'&&sample&&!sample.partial&&count===0)return null"))
  // A partial or failed read keeps the card: there the zero is not a fact.
  assert.ok(src.includes('!sample.partial'))
})
