// The site settings screen said «مفيش نصوص محمّلة، فالحفظ مقفول لحد ما تتحمّل» after a read that succeeded and found
// no stored copy, so it looked like a read that never finished. A failed read has its own alert; a read that found
// nothing says so and says how the save unlocks. A disabled primary button must not be painted like an active one.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const admin = readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')
const ui = readFileSync(new URL('../src/admin/ui.jsx', import.meta.url), 'utf8')
test('an empty stored copy is not described as an unfinished read', () => {
  assert.ok(!admin.includes('مفيش نصوص محمّلة، فالحفظ مقفول لحد ما تتحمّل'))
  assert.match(admin, /القراءة نجحت، بس مفيش نصوص للموقع متخزّنة/)
  assert.match(admin, /settingsReady&&!\[landingTitle/, 'the notice only shows after a landed read')
  assert.match(admin, /!staticLoading&&!settingsReady&&<p role="alert"[^>]*>إعدادات الموقع ما اتحمّلتش/, 'a failed read keeps its own alert')
})
test('empty site copy fields show the live default text and say it is inherited', () => {
  // The old placeholder said a default existed without saying what it was. Both fields now show the text the
  // site is actually rendering, from the same map the landing page reads, and mark it as inherited.
  assert.equal((admin.match(/placeholder=\{settingsReady\?/g) || []).length, 2)
  assert.match(admin, /placeholder=\{settingsReady\?arDefault:''\}/)
  assert.match(admin, /placeholder=\{settingsReady\?enDefault:''\}/)
  // A placeholder is faint and disappears the moment the field is clicked, so the inherited value is now printed as
  // text under the field: the admin reads what a visitor actually sees.
  assert.match(admin, /الموروث: «<bdi>\{arDefault\}<\/bdi>» — ده اللي الزائر بيشوفه دلوقتي\./, 'the inherited Arabic value is printed, not left in the placeholder')
  assert.match(admin, /الموروث بالإنجليزي: «<bdi dir="ltr">\{enDefault\}<\/bdi>» — ده اللي الزائر بيشوفه دلوقتي\./, 'the inherited English value is printed')
  assert.match(admin, /مفيش نص مخزّن، والموقع مش بيعرض حاجة هنا\./, 'a key with no default says so instead of promising one')
  const landing = readFileSync(new URL('../src/site/SiteLanding.jsx', import.meta.url), 'utf8')
  assert.match(landing, /landingCopyDefault\('landingSubtitle', lang\)/, 'the site reads the same map, not an inline copy')
  assert.ok(!landing.includes("tx('كل مشاويرك ومصالحك'"), 'the hero copy is no longer written inline in the page')
})
test('disabled primary buttons are grey, hover included', () => {
  for (const variant of ['primary', 'dark']) {
    const line = ui.split('\n').find(l => l.trim().startsWith(variant + ':'))
    assert.match(line, /disabled:bg-slate-200/)
    assert.match(line, /disabled:hover:bg-slate-200/)
  }
})

test('the website screen has its own button that forces the settings read', () => {
  const src = readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')
  assert.match(src, /loadStatic\(false,\['settings'\],true\)\}>\{staticLoading\?'جاري القراءة…':'تحديث من السيرفر'/)
})
