// أحمد، 10 ديسمبر: مقارنة بند بند مع شجرة ميوز خلصت بإن تلات بنود بس محتاجين ناخد بتاعهم، وزيهم بند رابع
// لقيته في المقارنة (مصدر صور المصحف). الاختبارات دي بتحرس الأربعة على مستوى الملف، لأن التغيير كله تنسيق
// وترتيب: ديسكليمر أصغر، سطر الصيام تحت الشريط، الحالة قبل التفاصيل، ومصدر الصور في صفحة المصادر.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8')

test('item 2: the independence footnote is the smaller, quieter line', () => {
  const src = read('src/components/IndependenceBanner.jsx')
  const line = src.split('\n').find(l => l.includes('const base =')) || ''
  assert.match(line, /pt-2\b/, 'top padding is pt-2')
  assert.match(line, /text-xs\b/, 'the size stays at the 12px floor')
  assert.match(line, /leading-5/, 'and leading-5')
  assert.ok(!/pt-3\b/.test(line), 'the old pt-3 is gone')
  assert.ok(!/leading-6/.test(line), 'the old line height is gone')
  assert.ok(!/text-\[1[01](\.\d+)?px\]/.test(line), 'nothing under the 12px floor')
})

test('item 5: the live (fasting) line sits under the progress bar, not above it', () => {
  const src = read('src/components/PrayerCardFace.jsx')
  const bar = src.indexOf('role="progressbar"')
  const fasting = src.indexOf('data-testid="home-live-line"')
  assert.ok(bar > 0 && fasting > 0, 'both are on the prayer card')
  assert.ok(fasting > bar, 'the fasting line comes after the bar in the card')
})

test('item 19: no flow is chosen for the reader, so no steps appear before they pick a status', () => {
  const src = read('src/components/Schools.jsx')
  assert.match(src, /const \[flowId, setFlowId\] = useState\(null\)/, 'the screen opens with no status chosen')
  assert.ok(!/useState\(SCHOOL_FLOWS\[0\]\.id\)/.test(src), 'it no longer opens on the first flow')
  assert.ok(!/\|\| flows\[0\]/.test(src), 'there is no silent fallback to the first flow')
  assert.match(src, /const curFlow = flowId \? \(flows\.find\(f => f\.id === flowId\) \|\| null\) : null/, 'curFlow is null until a status is picked')
  assert.match(src, /\{curFlow && <div className="rounded-3xl bg-white p-5/, 'the steps and papers card only draws with a flow')
  assert.match(src, /data-testid="schools-pick-status"/, 'and the screen says what to do instead')
})

test('the sources page names where the mushaf page images come from, and on what terms', () => {
  const page = read('src/components/SourcesPage.jsx')
  const rows = page.match(/data-testid="sources-worship-row"[\s\S]*?<\/li>/g) || []
  assert.equal(rows.length, 3, 'the text, the Madinah page, and the images')
  const images = rows.find(r => /صور صفحات المصحف|mushaf page images/.test(r))
  assert.ok(images, 'the images row is there')
  assert.match(images, /files\.quran\.app/, 'it names the archive the images are read from')
  assert.match(images, /مجمع الملك فهد/, 'and the body the pages belong to')
  assert.match(images, /من غير أي تعديل|unmodified/, 'and says the pages are shown unmodified')
})
