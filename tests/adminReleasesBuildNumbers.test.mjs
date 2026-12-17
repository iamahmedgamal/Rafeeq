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
  const panel=explainer.indexOf('{APP_BUILD}')
  const published=explainer.indexOf('{publishedRelease}')
  const draft=explainer.indexOf('{r.latestBuild')
  const preview=explainer.indexOf('{previewCurrentBuild}')
  assert.ok(panel>=0&&published>=0&&draft>=0&&preview>=0,'all four numbers appear in the sentence')
  assert.ok(panel<published&&published<draft&&draft<preview,'they are named in the order they appear on the screen')
  assert.match(explainer.slice(panel,published),/نسخة اللوحة/,'the first number is the panel reading this')
  assert.match(explainer.slice(published,draft),/آخر إصدار منشور/,'the second is the release published outside the panel, which the save is compared against')
  // 2026-12-09: the sentence used to call the form value «the draft saved on the server». Reading the published
  // release into the form made that untrue: the number in the form and the number on the server became two facts,
  // and a form filled from the published release is not saved yet. The sentence now names the form value as the
  // form value and names the stored number separately, so the guarantee is unchanged - the reader is told which
  // number is stored and which is only in the form - and the assertion follows the new wording.
  assert.match(explainer.slice(draft,preview),/هو اللي في الفورم دلوقتي/,'the third number is the form value, said as the form value')
  assert.doesNotMatch(explainer.slice(draft,preview),/المسودة المحفوظة على الخادم/,'the form value is not called the stored one')
  assert.match(growth,/واللي على الخادم دلوقتي/,'and the stored number is named next to it')
  assert.match(explainer.slice(preview),/افتراض للمعاينة/,'the third is only the preview assumption')
  assert.match(explainer.slice(preview),/مش محفوظ ومش منشور/,'and the sentence says it is neither saved nor published')
})

test('the build sample is one sentence: the count when it is known, the reason when it is not',()=>{
  // The card became a line (the parent's ruling: a card that only says «not applicable» is noise, but «we cannot
  // read this» is information). The guarantees stay: no bare number before the read, and a reason for every state.
  assert.ok(!/label="سجلات بناء غير مدعومة"/.test(growth),'the not-applicable tile is gone')
  assert.match(growth,/settingsState !== 'ready'\) sentence = at\('مش مقروءة \(\{msg\}\)، فمفيش عدد\.',\{msg:at\(sourceMessage\(settingsState\)\)\}\)/,'unread settings say so and why')
  assert.match(growth,/sample\.state !== 'ready'\) sentence = at\('مش مقروءة \(\{msg\}\)، فمفيش عدد\.',\{msg:at\(sourceMessage\(sample\.state\)\)\}\)/,'an unread sample says so and why')
  assert.match(growth,/'مفيش حد أدنى للبناء محدد في الإعدادات، فمفيش حاجة تتقارن\.'/,'no minimum build is its own sentence')
  assert.match(growth,/fmtNum\(sample\.outdated \?\? null,lang\)/,'a read sample shows the count, not a dash')
})

test('the saved release fields say they are the server copy, not the running panel',()=>{
  assert.match(growth,/title=\{at\('بيانات الإصدار'\)\} subtitle=\{at\('[^']*مش نسخة اللوحة اللي شغالة/,'the card says which build it holds')
})
