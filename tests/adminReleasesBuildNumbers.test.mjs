import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// Three build numbers on one screen with nothing saying which was which: the panel's own build, the draft
// saved on the server, and the guess the preview was using. The fix named each one, and it also replaced a
// tile that printed a dash when it had nothing to print with two named states.
const growth=readFileSync(new URL('../src/admin/AdminGrowth.jsx',import.meta.url),'utf8')

const explainerLine=()=>growth.split('\n').find(row=>row.includes('تلات أرقام بناء'))||''

test('each build number on the screen is named with what it actually is',()=>{
  const explainer=explainerLine()
  assert.ok(explainer,'the screen says there are three build numbers on it')
  const panel=explainer.indexOf('Build {APP_BUILD}')
  const draft=explainer.indexOf('Build {r.latestBuild')
  const preview=explainer.indexOf('Build {previewCurrentBuild}')
  assert.ok(panel>=0&&draft>=0&&preview>=0,'all three numbers appear in the sentence')
  assert.ok(panel<draft&&draft<preview,'they are named in the order they appear on the screen')
  assert.match(explainer.slice(panel,draft),/نسخة اللوحة/,'the first number is the panel reading this')
  assert.match(explainer.slice(draft,preview),/المسودة المحفوظة على الخادم/,'the second is the saved draft, not the published app')
  assert.match(explainer.slice(preview),/افتراض للمعاينة/,'the third is only the preview assumption')
  assert.match(explainer.slice(preview),/مش محفوظ ومش منشور/,'and the sentence says it is neither saved nor published')
})

test('the outdated-builds tile names its two empty states instead of printing a dash',()=>{
  const tile=growth.split('\n').find(row=>row.includes('سجلات ببناء غير مدعوم'))
  assert.ok(tile,'the tile is still on the screen')
  assert.match(tile,/settingsState !== 'ready' \? 'مش مقروء'/,'before the settings read settles it says it could not read them')
  assert.match(tile,/'مش منطبق'/,'when no minimum build is set it says the count does not apply')
  assert.ok(!/fmtNum\(settingsState === 'ready' \? sample\.outdated : null\)/.test(tile),'it no longer renders a bare number-or-nothing')
})

test('the saved release fields say they are the server copy, not the running panel',()=>{
  assert.match(growth,/title="بيانات الإصدار" subtitle="[^"]*مش نسخة اللوحة اللي شغالة/,'the card says which build it holds')
})
