import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const panel = fs.readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')

test('the social tab shows a preview image built by the same generator as the download', () => {
  assert.ok(panel.includes('data-testid="social-card-preview"'), 'the preview must be in the panel')
  const preview = panel.slice(panel.indexOf('socialPreview.url&&<img'), panel.indexOf('socialPreview.url&&<img') + 400)
  assert.ok(preview.includes('socialPreview.url'), 'the image src is the generated object url')
  const effect = panel.slice(panel.indexOf('const [socialPreview'), panel.indexOf('const [socialPreview') + 1600)
  assert.ok(effect.includes('generateSocialPostCardPng'), 'the preview uses the same card generator as the file')
  assert.ok(/\[socialPostTag,socialPostTitle,socialPostBody\]/.test(effect), 'the preview follows every field the card draws')
})

test('the preview is released, and it appears before the download button', () => {
  assert.ok(panel.includes('URL.revokeObjectURL(prev.url)'), 'an old preview url must be released')
  const img = panel.indexOf('data-testid="social-card-preview"')
  const button = panel.indexOf(">{at(at('تحميل بطاقة البوست'))}</button>")
  assert.ok(img > 0 && button > img, 'the preview must come before the download button')
})

test('a failed preview says so and does not block the download', () => {
  assert.ok(panel.includes('تعذر رسم المعاينة. زرار التحميل لسه بيولّد البطاقة.'))
  assert.ok(panel.includes(">{at(at('تحميل بطاقة البوست'))}</button>"), 'the download button stays')
})
