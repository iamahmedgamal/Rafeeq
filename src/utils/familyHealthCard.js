import { ensureFontsReady, drawRoundedRect, drawBrandedHeader, drawBrandedFooter, RAFEEQ_FONT_FAMILY } from './familyCard.js'
// Full-build only: used by the family hub. Kept out of familyCard.js so the Play bundle carries no health card.
// 1. Family Health, Medications & Vaccinations Summary Card (قسم أسرتك)
export async function generateFamilyHealthCardPng({ meds = [], vaccines = [], includeVaccines = false }) {
  await ensureFontsReady()
  const w = 960
  const activeMeds = meds.filter(m=>!m.stopped&&(m.ongoing||Number(m.taken||0)<Number(m.total)))
  const upcomingVacs = includeVaccines ? vaccines : []
  const vacSectionHeight = includeVaccines ? Math.max(58, Math.min(upcomingVacs.length, 6) * 34 + 24) : 0
  const medsSectionHeight = activeMeds.length ? activeMeds.length * 84 : 78
  const h = Math.max(
    includeVaccines ? 520 : 400,
    200 + medsSectionHeight + (includeVaccines ? 30 + vacSectionHeight : 0) + 34 + 82
  )

  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')

  // Warm Cream paper background matching app theme
  ctx.fillStyle = '#F7F8F4'
  ctx.fillRect(0, 0, w, h)

  drawBrandedHeader(ctx, w, {
    badge: 'رفيق | Rafeeq',
    title: 'بطاقة متابعة الأدوية',
    subtitle: includeVaccines ? 'جرعات ومواعيد · تشمل التطعيمات' : 'أسماء الأدوية والجرعات والمواعيد'
  })

  let y = 182
  ctx.direction = 'rtl'
  ctx.textAlign = 'right'

  // Section 1: Active Medications
  ctx.fillStyle = '#123F46'
  ctx.font = `800 21px ${RAFEEQ_FONT_FAMILY}`
  ctx.fillText(`💊 الأدوية والجرعات النشطة (${activeMeds.length})`, w - 36, y)
  y += 18

  if (!activeMeds.length) {
    drawRoundedRect(ctx, 36, y, w - 72, 62, 16)
    ctx.fillStyle = '#FFFFFF'
    ctx.fill()
    ctx.strokeStyle = '#DCE6E2'
    ctx.lineWidth = 1.5
    ctx.stroke()
    ctx.fillStyle = '#64748B'
    ctx.font = `600 17px ${RAFEEQ_FONT_FAMILY}`
    ctx.fillText('لا توجد أدوية نشطة مسجلة حالياً لهذا الفرد.', w - 58, y + 38)
    y += 78
  } else {
    activeMeds.forEach(m => {
      drawRoundedRect(ctx, 36, y, w - 72, 74, 16)
      ctx.fillStyle = '#FFFFFF'
      ctx.fill()
      ctx.strokeStyle = '#BDE5D9'
      ctx.lineWidth = 2
      ctx.stroke()

      // Right accent bar
      drawRoundedRect(ctx, w - 44, y + 10, 6, 54, 3)
      ctx.fillStyle = '#168B78'
      ctx.fill()

      ctx.fillStyle = '#0B2529'
      ctx.font = `800 19px ${RAFEEQ_FONT_FAMILY}`
      const title = `${m.name || 'دواء'} — الجرعة: ${m.dose || 'حسب إرشاد الطبيب'}`
      ctx.fillText(title, w - 60, y + 30, w - 134)

      const interval = Number(m.hrs)
      const start = Date.parse(m.startAt)
      const next = Number.isFinite(start) && interval > 0 ? start + Number(m.taken||0)*interval*3600000 : NaN
      const when = Number.isFinite(next) ? new Date(next).toLocaleString('ar-EG-u-nu-latn',{timeZone:'Africa/Cairo',dateStyle:'medium',timeStyle:'short'}) : 'غير مسجّل'
      ctx.fillStyle = '#475569'
      ctx.font = `600 15px ${RAFEEQ_FONT_FAMILY}`
      ctx.fillText(`ميعاد الجرعة المسجّل: ${when}`, w - 60, y + 56, w - 134)
      y += 84
    })
  }

  if (includeVaccines) {
    y += 12
    ctx.fillStyle = '#123F46'
    ctx.font = `800 21px ${RAFEEQ_FONT_FAMILY}`
    ctx.fillText(`💉 التطعيمات المستحقة / القادمة (${upcomingVacs.length})`, w - 36, y)
    y += 18

    drawRoundedRect(ctx, 36, y, w - 72, Math.max(58, Math.min(upcomingVacs.length, 6) * 34 + 24), 16)
    ctx.fillStyle = '#FFFFFF'
    ctx.fill()
    ctx.strokeStyle = '#DCE6E2'
    ctx.lineWidth = 1.5
    ctx.stroke()

    if (!upcomingVacs.length) {
      ctx.fillStyle = '#168B78'
      ctx.font = `700 17px ${RAFEEQ_FONT_FAMILY}`
      ctx.fillText('✓ جميع التطعيمات الأساسية المقررة حتى العمر الحالي مكتملة.', w - 58, y + 36)
    } else {
      let vy = y + 32
      upcomingVacs.slice(0, 6).forEach(v => {
        ctx.fillStyle = '#0B2529'
        ctx.font = `700 16px ${RAFEEQ_FONT_FAMILY}`
        ctx.fillText(`• ${v.name} — المرحلة: ${v.ageLabel || 'حسب الجدول'}`, w - 58, vy)
        vy += 32
      })
    }
  }

  drawBrandedFooter(ctx, w, h, 'بطاقة رفيق الصحية · للاستشارات الطبية راجع الطبيب المختص')
  return new Promise(resolve => canvas.toBlob(blob => resolve(blob), 'image/png'))
}
