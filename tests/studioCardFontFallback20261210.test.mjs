import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

// قرار 10 ديسمبر 2026: فشل تحميل خط Alexandria كان بيطلع استثناء من generateStudioCardPng،
// فشاشة المعاينة كانت بتقول «المعاينة ما اتجهّزتش» بدل ما ترسم بخط بديل. التست ده بيثبت
// إن مسار الخط محمي، وإن العلم بيوصل للمعاينة، وإن قرار بطاقة الآية لسه مقصود ومكتوب.

const img = fs.readFileSync('src/utils/studioCardImage.js', 'utf8')
const gallery = fs.readFileSync('src/components/CardsGallery.jsx', 'utf8')
const ui = fs.readFileSync('src/utils/uiText.js', 'utf8')

test('a failed brand-font load draws with the system font instead of failing the whole card', () => {
  const guarded = /try \{\s*await Promise\.all\(\[document\.fonts\?\.load\(`700 44px \$\{font\}`[^\]]*\]\)\s*\} catch \{ fontFallback=true \}/
  assert.ok(guarded.test(img), 'the Alexandria font load must stay inside try/catch and record the fallback')
  // الشكل القديم (تحميل الخط وبعده مباشرة إنشاء الكانفس) ممنوع يرجع: كان ده اللي بيرمي استثناء.
  assert.ok(!/document\.fonts\?\.load[^\n]*\)\]\)\n\s*const canvas=/.test(img), 'no unguarded font load may come back')
  assert.ok(img.includes('system-ui'), 'the canvas font stack must keep a system fallback')
  assert.ok(img.includes('if(png&&fontFallback)png.fontFallback=true'), 'the generated image must carry the fallback flag')
})

test('the preview shows a small warning when the fallback font was used', () => {
  assert.ok(gallery.includes('setFontFallback(!!blob.fontFallback)'), 'the preview must read the flag off the image')
  assert.ok(gallery.includes("tx('cards-font-fallback')"), 'the preview must show the fallback note')
  assert.ok(ui.includes("'cards-font-fallback'"), 'the note text must exist in the ui text map')
  // الرسالة القديمة تفضل للحالات اللي فعلاً مفيش صورة، مش لغياب الخط.
  assert.ok(ui.includes("'cards-preview-failed'"))
})

test('the devotional card still refuses a missing Quran font, and the reason is on record', () => {
  assert.ok(img.includes('if(devotional&&!(await ensureQuranFont(template.body))) return null'), 'devotional null path is a product decision, not a bug')
  const comment = img.slice(img.indexOf('// خط الآيات'), img.indexOf('const QURAN_FONT'))
  assert.ok(comment.includes('مربعات فاضية'), 'the reason for the devotional refusal must stay written above it')
})
