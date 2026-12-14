import { PRAYER_CARD_HEIGHT, PRAYER_CARD_WIDTH, prayerCardImageProblem } from '../utils/prayerCardBackground.js'

// A picture the owner picks becomes the one image the card can carry: 1170x450, WebP, inside the weight budget.
// Cropped to cover rather than letterboxed, so the card's full width is filled with the picture instead of bars;
// the quality ladder stops at the first setting that fits, so a photograph never loses more than the budget needs.
const QUALITIES = [0.86, 0.8, 0.74, 0.68, 0.62, 0.56, 0.5, 0.44, 0.38]
const MAX_SOURCE_BYTES = 15 * 1024 * 1024

export const PRAYER_CARD_IMAGE_ERRORS = {
  type: 'اختار صورة (JPG أو PNG أو WebP أو HEIC). الملف ده مش صورة.',
  large: 'الصورة أكبر من 15 ميجابايت. صغّرها أو اختار غيرها.',
  broken: 'الصورة ما اتقرتش. جرّب صورة تانية.',
  webp: 'المتصفح ده مش قادر يطلع WebP. استخدم Chrome أو Edge من الكمبيوتر.',
  weight: 'الصورة ما نزلتش تحت 50 كيلوبايت حتى بأقل جودة. جرّب صورة أبسط.'
}

export async function preparePrayerCardImage(file) {
  if (!file || !/^image\//.test(String(file.type || ''))) throw new Error('type')
  if (file.size > MAX_SOURCE_BYTES) throw new Error('large')
  let bitmap
  try { bitmap = await createImageBitmap(file) } catch { throw new Error('broken') }
  try {
    const canvas = document.createElement('canvas')
    canvas.width = PRAYER_CARD_WIDTH
    canvas.height = PRAYER_CARD_HEIGHT
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('webp')
    // Cover: the smaller of the two scales leaves a gap on one axis, so the larger one fills both and the overflow is
    // trimmed evenly on each side.
    const scale = Math.max(PRAYER_CARD_WIDTH / bitmap.width, PRAYER_CARD_HEIGHT / bitmap.height)
    const width = Math.round(bitmap.width * scale)
    const height = Math.round(bitmap.height * scale)
    ctx.drawImage(bitmap, Math.round((PRAYER_CARD_WIDTH - width) / 2), Math.round((PRAYER_CARD_HEIGHT - height) / 2), width, height)
    for (const quality of QUALITIES) {
      const dataUrl = canvas.toDataURL('image/webp', quality)
      if (!dataUrl.startsWith('data:image/webp')) throw new Error('webp')
      const problem = prayerCardImageProblem(dataUrl)
      if (problem === null) return { dataUrl, quality }
      if (problem !== 'weight') throw new Error(problem)
    }
    throw new Error('weight')
  } finally { bitmap.close?.() }
}
