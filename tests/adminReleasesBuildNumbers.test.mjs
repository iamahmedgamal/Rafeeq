import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// Build numbers on one screen with nothing saying which was which: the panel's own build, the draft saved on
// the server, and the guess the preview was using. The fix named each one, and it also replaced a tile that
// printed a dash when it had nothing to print with two named states. A fourth number joined them when the save
// started being refused for a draft build the published release does not have, so the sentence names that one
// too - and it stopped counting them, because a count is wrong the moment the published release was not read.
const growth=readFileSync(new URL('../src/admin/AdminGrowth.jsx',import.meta.url),'utf8')

const explainerLine=()=>growth.split('\n').find(row=>row.includes('كل رقم بناء على الشاشة دي'))||''

test('each build number on the screen is named with what it actually is',()=>{
  const explainer=explainerLine()
  assert.ok(explainer,'the screen says the build numbers on it each mean something different')
  const panel=explainer.indexOf('بناء {APP_BUILD}')
  const published=explainer.indexOf('بناء {published')
  const draft=explainer.indexOf('بناء {r.latestBuild')
  const preview=explainer.indexOf('بناء {previewCurrentBuild}')
  assert.ok(panel>=0&&published>=0&&draft>=0&&preview>=0,'all four numbers appear in the sentence')
  assert.ok(panel<published&&published<draft&&draft<preview,'they are named in the order they appear on the screen')
  assert.match(explainer.slice(panel,published),/نسخة اللوحة/,'the first number is the panel reading this')
  assert.match(explainer.slice(published,draft),/آخر إصدار منشور/,'the second is the release published outside the panel, which the save is compared against')
  assert.match(explainer.slice(draft,preview),/المسودة المحفوظة على الخادم/,'the third is the saved draft, not the published app')
  assert.match(explainer.slice(preview),/افتراض للمعاينة/,'the third is only the preview assumption')
  assert.match(explainer.slice(preview),/مش محفوظ ومش منشور/,'and the sentence says it is neither saved nor published')
})

test('the outdated-builds tile names its two empty states instead of printing a dash',()=>{
  const tile=growth.split('\n').find(row=>row.includes('سجلات بناء غير مدعومة'))
  assert.ok(tile,'the tile is still on the screen')
  assert.match(tile,/settingsState !== 'ready' \? 'مش متاح'/,'before the settings read settles it says they are unavailable')
  assert.match(tile,/'مش منطبق'/,'when no minimum build is set it says the count does not apply')
  assert.ok(!/fmtNum\(settingsState === 'ready' \? sample\.outdated : null\)/.test(tile),'it no longer renders a bare number-or-nothing')
})

test('the saved release fields say they are the server copy, not the running panel',()=>{
  assert.match(growth,/title="بيانات الإصدار" subtitle="[^"]*مش نسخة اللوحة اللي شغالة/,'the card says which build it holds')
})
