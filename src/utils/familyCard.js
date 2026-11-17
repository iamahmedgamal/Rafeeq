// Generates an offline PNG summary card of a family member's active medications and vaccinations.
export async function generateFamilyHealthCardPng({ member, meds = [], vaccines = [], calcAge }) {
  const w = 900
  const activeMeds = Array.isArray(meds) ? meds : []
  const upcomingVacs = Array.isArray(vaccines) ? vaccines : []
  const h = Math.max(520, 260 + activeMeds.length * 76 + Math.min(upcomingVacs.length, 5) * 34 + 90)

  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')

  // Background
  ctx.fillStyle = '#F7FBF9'
  ctx.fillRect(0, 0, w, h)

  // Header gradient
  const grad = ctx.createLinearGradient(0, 0, w, 0)
  grad.addColorStop(0, '#0D2F35')
  grad.addColorStop(1, '#157A6E')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, 130)

  ctx.direction = 'rtl'
  ctx.textAlign = 'right'
  ctx.fillStyle = '#FFFFFF'
  ctx.font = 'bold 30px sans-serif'
  ctx.fillText('بطاقة رفيق الصحية — ملخص الأدوية والتطعيمات', w - 40, 56)

  const ageTxt = calcAge && member?.birthDate ? (calcAge(member.birthDate)?.label || '') : ''
  ctx.fillStyle = '#CFFAFE'
  ctx.font = 'bold 20px sans-serif'
  ctx.fillText(`${member?.name || 'الأسرة'} (${member?.relation || 'فرد'})${ageTxt ? ' · ' + ageTxt : ''}`, w - 40, 98)

  ctx.textAlign = 'left'
  ctx.font = '16px sans-serif'
  ctx.fillStyle = '#E2E8F0'
  ctx.fillText(new Date().toLocaleDateString('en-GB'), 40, 98)

  // Section 1: Medications
  let y = 175
  ctx.textAlign = 'right'
  ctx.fillStyle = '#0D2F35'
  ctx.font = 'bold 22px sans-serif'
  ctx.fillText(`الأدوية والجرعات النشطة (${activeMeds.length})`, w - 40, y)
  y += 22

  if (!activeMeds.length) {
    ctx.fillStyle = '#64748B'
    ctx.font = '18px sans-serif'
    ctx.fillText('لا توجد أدوية مسجلة حالياً.', w - 40, y + 32)
    y += 56
  } else {
    activeMeds.forEach(m => {
      ctx.fillStyle = '#FFFFFF'
      ctx.strokeStyle = '#D1FAE5'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.roundRect(40, y, w - 80, 64, 14)
      ctx.fill()
      ctx.stroke()

      ctx.fillStyle = '#0D2F35'
      ctx.font = 'bold 19px sans-serif'
      const title = `${m.name || 'دواء'} — الجرعة: ${m.dose || 'حسب الإرشاد'}`
      ctx.fillText(title, w - 58, y + 26)

      const lastHist = Array.isArray(m.doseHistory) && m.doseHistory.length ? m.doseHistory[0] : null
      const lastStr = lastHist ? new Date(lastHist).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : 'لم تُسجّل'
      ctx.fillStyle = '#475569'
      ctx.font = '16px sans-serif'
      ctx.fillText(`كل ${m.hrs || 8} ساعات · الجرعات المأخوذة: ${m.taken || 0}/${m.total || 0} · آخر جرعة: ${lastStr}`, w - 58, y + 50)
      y += 74
    })
  }

  // Section 2: Upcoming Vaccinations
  y += 20
  ctx.fillStyle = '#0D2F35'
  ctx.font = 'bold 22px sans-serif'
  ctx.fillText(`التطعيمات المستحقة / القادمة (${upcomingVacs.length})`, w - 40, y)
  y += 30
  if (!upcomingVacs.length) {
    ctx.fillStyle = '#059669'
    ctx.font = '18px sans-serif'
    ctx.fillText('كل التطعيمات الأساسية حتى العمر الحالي مكتملة ✓', w - 40, y)
  } else {
    upcomingVacs.slice(0, 5).forEach(v => {
      ctx.fillStyle = '#334155'
      ctx.font = '17px sans-serif'
      ctx.fillText(`• ${v.name} (${v.ageLabel || ''})`, w - 48, y)
      y += 30
    })
  }

  // Footer
  ctx.fillStyle = '#64748B'
  ctx.font = '15px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('تم الإنشاء محلياً من تطبيق رفيق (eg.rafeeq.app) · للمراجعة الطبية مع الطبيب المختص', w / 2, h - 24)

  return new Promise(resolve => canvas.toBlob(blob => resolve(blob), 'image/png'))
}
