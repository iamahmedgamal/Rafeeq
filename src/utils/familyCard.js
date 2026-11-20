import { CARD_PALETTES } from './cardsStudio.js'
import { registerModal } from './modalStack.js'
let closePngPreview = null
// Unified Rafeeq Branded Image Card Generator (V2.0.0)
// Renders high-resolution RTL Arabic PNG cards using the official 'Alexandria' font,
// the official Rafeeq R-emblem logo (matching public/icon.svg), and https://rafeeq-eg.vercel.app/

export const RAFEEQ_OFFICIAL_URL = 'https://rafeeq-eg.vercel.app/'
export const RAFEEQ_FONT_FAMILY = "'Alexandria', 'Cairo', system-ui, -apple-system, sans-serif"

async function ensureFontsReady() {
  if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
    try { await document.fonts.ready } catch {}
  }
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, radius)
  } else {
    ctx.moveTo(x + radius, y)
    ctx.arcTo(x + w, y, x + w, y + h, radius)
    ctx.arcTo(x + w, y + h, x, y + h, radius)
    ctx.arcTo(x, y + h, x, y, radius)
    ctx.arcTo(x, y, x + w, y, radius)
    ctx.closePath()
  }
}

// Draws the exact official Rafeeq logo from public/icon.svg at (x, y) with width/height = size
export function drawRafeeqBrandLogo(ctx, x, y, size = 64) {
  ctx.save()
  const scale = size / 200
  ctx.translate(x, y)
  ctx.scale(scale, scale)

  // Rounded dark Nile square background
  drawRoundedRect(ctx, 0, 0, 200, 200, 44)
  ctx.fillStyle = '#0B2529'
  ctx.fill()
  ctx.lineWidth = 5
  ctx.strokeStyle = '#1E4D54'
  ctx.stroke()

  // Main 'R' stem and loop: M68 152 V50 H108 A29 29 0 0 1 108 108 H68
  ctx.beginPath()
  ctx.moveTo(68, 152)
  ctx.lineTo(68, 50)
  ctx.lineTo(108, 50)
  ctx.arc(108, 79, 29, -Math.PI / 2, Math.PI / 2, false)
  ctx.lineTo(68, 108)
  ctx.strokeStyle = '#F7F8F4'
  ctx.lineWidth = 17
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.stroke()

  // Mint leg: M108 108 C130 112 128 138 148 150
  ctx.beginPath()
  ctx.moveTo(108, 108)
  ctx.bezierCurveTo(130, 112, 128, 138, 148, 150)
  ctx.strokeStyle = '#BDE5D9'
  ctx.lineWidth = 17
  ctx.lineCap = 'round'
  ctx.stroke()

  // Brass Gold dot: cx="160" cy="158" r="11"
  ctx.beginPath()
  ctx.arc(160, 158, 11, 0, Math.PI * 2)
  ctx.fillStyle = '#F4B942'
  ctx.fill()

  ctx.restore()
}

function wrapRtlLines(ctx, text = '', maxWidth = 760) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean)
  if (!words.length) return []
  const lines = []
  let cur = ''
  for (const w of words) {
    const candidate = cur ? `${cur} ${w}` : w
    if (ctx.measureText(candidate).width > maxWidth && cur) {
      lines.push(cur)
      cur = w
    } else {
      cur = candidate
    }
  }
  if (cur) lines.push(cur)
  return lines
}

function drawBrandedHeader(ctx, w, { badge = 'تطبيق رفيق · Rafeeq', title = '', subtitle = '' }) {
  const headerH = 156
  const grad = ctx.createLinearGradient(0, 0, w, headerH)
  grad.addColorStop(0, '#0B2529')
  grad.addColorStop(0.55, '#123F46')
  grad.addColorStop(1, '#168B78')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, headerH)

  // Subtle decorative glow circle on left
  ctx.fillStyle = 'rgba(244, 185, 66, 0.10)'
  ctx.beginPath()
  ctx.arc(110, 78, 95, 0, Math.PI * 2)
  ctx.fill()

  // Official Rafeeq Logo on the right (RTL start)
  drawRafeeqBrandLogo(ctx, w - 104, 28, 68)

  // Brand badge & title to the left of the logo
  ctx.direction = 'rtl'
  ctx.textAlign = 'right'
  ctx.fillStyle = '#F4B942'
  ctx.font = `700 16px ${RAFEEQ_FONT_FAMILY}`
  ctx.fillText(badge, w - 120, 48)

  ctx.fillStyle = '#F7F8F4'
  ctx.font = `800 28px ${RAFEEQ_FONT_FAMILY}`
  ctx.fillText(String(title || '').slice(0, 48), w - 120, 86)

  ctx.fillStyle = '#BDE5D9'
  ctx.font = `600 18px ${RAFEEQ_FONT_FAMILY}`
  ctx.fillText(String(subtitle || '').slice(0, 65), w - 120, 120)

  // Top-left URL pill & date
  ctx.direction = 'ltr'
  ctx.textAlign = 'left'
  drawRoundedRect(ctx, 32, 26, 235, 34, 10)
  ctx.fillStyle = 'rgba(11, 37, 41, 0.55)'
  ctx.fill()
  ctx.fillStyle = '#F4B942'
  ctx.font = `700 14px ${RAFEEQ_FONT_FAMILY}`
  ctx.fillText('rafeeq-eg.vercel.app', 48, 48)

  ctx.fillStyle = '#E2E8F0'
  ctx.font = `600 14px ${RAFEEQ_FONT_FAMILY}`
  ctx.fillText(new Date().toLocaleDateString('en-GB'), 36, 120)
}

function drawBrandedFooter(ctx, w, h, note = 'رفيق — معاك في كل خطوة') {
  const footerH = 74
  const y = h - footerH
  ctx.fillStyle = '#0B2529'
  ctx.fillRect(0, y, w, footerH)

  // Gold accent line above footer
  ctx.fillStyle = '#F4B942'
  ctx.fillRect(0, y, w, 4)

  drawRafeeqBrandLogo(ctx, w - 76, y + 15, 44)

  ctx.direction = 'rtl'
  ctx.textAlign = 'right'
  ctx.fillStyle = '#F7F8F4'
  ctx.font = `700 16px ${RAFEEQ_FONT_FAMILY}`
  ctx.fillText(note, w - 88, y + 34)

  ctx.fillStyle = '#BDE5D9'
  ctx.font = `600 13px ${RAFEEQ_FONT_FAMILY}`
  ctx.fillText('تم الإنشاء محلياً بخصوصية تامة عبر تطبيق رفيق', w - 88, y + 56)

  ctx.direction = 'ltr'
  ctx.textAlign = 'left'
  drawRoundedRect(ctx, 32, y + 17, 290, 40, 12)
  ctx.fillStyle = '#F4B942'
  ctx.fill()
  ctx.fillStyle = '#0B2529'
  ctx.font = `800 16px ${RAFEEQ_FONT_FAMILY}`
  ctx.fillText(RAFEEQ_OFFICIAL_URL, 48, y + 43)
}

function openPngPreviewOverlay(dataUrl, blob, filename, title) {
  if (typeof document === 'undefined') return
  closePngPreview?.()
  const wrap = document.createElement('div')
  wrap.id = 'rfq-png-preview-modal'
  wrap.setAttribute('role','dialog')
  wrap.setAttribute('aria-modal','true')
  wrap.setAttribute('aria-label',title)
  const previousFocus=document.activeElement
  wrap.dir = 'rtl'
  wrap.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(11,37,41,0.86);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px;'
  wrap.innerHTML = `
    <div style="background:#fff;border-radius:24px;max-width:440px;width:100%;max-height:90vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,0.35);">
      <div style="display:flex;align-items:center;justify-content:space-between;padding:12px 16px;border-bottom:1px solid #e2e8f0;font-family:Alexandria,sans-serif;">
        <strong style="font-size:13px;color:#0B2529;">${String(title || 'بطاقة رفيق').replace(/</g, '&lt;')}</strong>
        <button id="rfq-png-close" style="background:#f1f5f9;border:none;border-radius:10px;padding:6px 12px;font-size:12px;font-weight:700;color:#0B2529;cursor:pointer;">إغلاق</button>
      </div>
      <div style="padding:12px;overflow:auto;background:#F7F8F4;display:flex;justify-content:center;">
        <img src="${dataUrl}" alt="Rafeeq Card" style="width:100%;height:auto;border-radius:16px;display:block;box-shadow:0 4px 16px rgba(0,0,0,0.08);" />
      </div>
      <div style="display:flex;gap:8px;padding:12px 16px;border-top:1px solid #e2e8f0;font-family:Alexandria,sans-serif;">
        <a id="rfq-png-dl" href="${dataUrl}" download="${String(filename || 'rafeeq-card.png').replace(/"/g, '')}" style="flex:1;text-align:center;background:#168B78;color:#fff;text-decoration:none;border-radius:14px;padding:10px 12px;font-size:12px;font-weight:700;">حفظ الصورة</a>
        <button id="rfq-png-share" style="flex:1;background:#0B2529;color:#F4B942;border:none;border-radius:14px;padding:10px 12px;font-size:12px;font-weight:700;cursor:pointer;">مشاركة</button>
      </div>
    </div>
  `
  document.body.appendChild(wrap)
  const toBase64 = () => String(dataUrl || '').split(',')[1] || ''
  let unregister=()=>{}
  const close=()=>{wrap.remove();unregister();closePngPreview=null;previousFocus?.focus?.({preventScroll:true})}
  unregister=registerModal(close)
  closePngPreview=close
  wrap.querySelector('#rfq-png-close').onclick = close
  wrap.querySelector('#rfq-png-close').focus()
  wrap.onclick = e => { if (e.target === wrap) close() }
  const dlBtn = wrap.querySelector('#rfq-png-dl')
  dlBtn.onclick = async e => {
    const cap = typeof window !== 'undefined' ? window.Capacitor : null
    if (!cap?.isNativePlatform?.()) return
    e.preventDefault()
    try {
      const sys = cap?.Plugins?.RafeeqSystem
      const b64 = toBase64()
      if (sys?.saveFile) {
        const saved=await sys.saveFile({ filename, base64: b64, mimeType: 'image/png' })
        dlBtn.textContent = saved?.location==='app'?'تم الحفظ في ملفات التطبيق ✓':'تم الحفظ في التنزيلات ✓'
        return
      }
      if (sys?.shareFile) {
        await sys.shareFile({ filename, base64: b64, mimeType: 'image/png', title })
      }
    } catch {}
  }
  wrap.querySelector('#rfq-png-share').onclick = async () => {
    try {
      const cap = typeof window !== 'undefined' ? window.Capacitor : null
      if (cap?.isNativePlatform?.() && cap?.Plugins?.RafeeqSystem?.shareFile) {
        await cap.Plugins.RafeeqSystem.shareFile({ filename, base64: toBase64(), mimeType: 'image/png', title })
        return
      }
      const file = new File([blob], filename, { type: 'image/png' })
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title, text: `${title} — ${RAFEEQ_OFFICIAL_URL}` })
        return
      }
      if (navigator.share) {
        await navigator.share({ title, text: `${title} — ${RAFEEQ_OFFICIAL_URL}`, url: RAFEEQ_OFFICIAL_URL })
      }
    } catch {}
  }
}

export async function shareOrDownloadPngBlob(blob, filename = 'rafeeq-card.png', title = 'بطاقة من تطبيق رفيق') {
  if (!blob) return false
  try {
    const file = new File([blob], filename, { type: 'image/png' })
    if (typeof navigator !== 'undefined' && navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        files: [file],
        title,
        text: `${title} — تطبيق رفيق: ${RAFEEQ_OFFICIAL_URL}`
      })
      return true
    }
  } catch {}
  try {
    const dataUrl = await new Promise((res, rej) => {
      const r = new FileReader()
      r.onload = () => res(String(r.result || ''))
      r.onerror = rej
      r.readAsDataURL(blob)
    })
    openPngPreviewOverlay(dataUrl, blob, filename, title)
  } catch {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 4000)
  }
  return true
}

export function isAdultFamilyMember(member = {}, calcAge = null) {
  if (!member) return true
  const rel = String(member.relation || '').trim()
  if (member.id === 'self' || ['شخصي', 'الزوج', 'الزوجة', 'زوج', 'زوجة', 'أب', 'أم', 'شخص بالغ', 'أخرى'].includes(rel)) {
    return true
  }
  if (rel === 'طفل' || rel === 'طفلة' || rel === 'ابن' || rel === 'ابنة') {
    if (typeof calcAge === 'function' && member.birthDate) {
      const a = calcAge(member.birthDate)
      if (a && typeof a.months === 'number' && a.months >= 144) return true
    }
    return false
  }
  if (typeof calcAge === 'function' && member.birthDate) {
    const a = calcAge(member.birthDate)
    if (a && typeof a.months === 'number') return a.months >= 144
  }
  return true
}

// 1. Family Health, Medications & Vaccinations Summary Card (قسم أسرتك)
export async function generateFamilyHealthCardPng({ member, meds = [], vaccines = [], fevers = [], calcAge }) {
  await ensureFontsReady()
  const w = 960
  const activeMeds = Array.isArray(meds) ? meds : []
  const isAdult = isAdultFamilyMember(member, calcAge)
  const upcomingVacs = isAdult ? [] : (Array.isArray(vaccines) ? vaccines : [])
  const recentFevers = Array.isArray(fevers) ? fevers.slice(0, 3) : []
  const vacSectionHeight = isAdult ? 0 : (Math.max(1, Math.min(upcomingVacs.length, 6)) * 38 + 76)
  const h = Math.max(
    isAdult ? 520 : 640,
    185 +
      Math.max(1, activeMeds.length) * 86 +
      (recentFevers.length ? 95 : 0) +
      vacSectionHeight +
      115
  )

  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')

  // Warm Cream paper background matching app theme
  ctx.fillStyle = '#F7F8F4'
  ctx.fillRect(0, 0, w, h)

  const ageObj = calcAge && member?.birthDate ? calcAge(member.birthDate) : { months: 0, label: '' }
  const ageTxt = ageObj?.label || ''
  drawBrandedHeader(ctx, w, {
    badge: isAdult ? 'رفيق العائلة · بطاقة متابعة الأدوية والجرعات' : 'رفيق العائلة · سجل صحة الطفل والأدوية والتطعيمات',
    title: `بطاقة متابعة: ${member?.name || 'الأسرة'}`,
    subtitle: `${member?.relation || 'فرد بالأسرة'}${ageTxt ? ' · السن: ' + ageTxt : ''}`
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
      ctx.fillText(title.slice(0, 62), w - 60, y + 30)

      const lastHist = Array.isArray(m.doseHistory) && m.doseHistory.length ? m.doseHistory[0] : null
      const lastStr = lastHist ? new Date(lastHist).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : 'لم تُسجّل بعد'
      const modeStr = m.ongoing ? `مستمر يومياً (${m.taken || 0} جرعة)` : `الجرعات: ${m.taken || 0}/${m.total || 0}`
      ctx.fillStyle = '#475569'
      ctx.font = `600 15px ${RAFEEQ_FONT_FAMILY}`
      ctx.fillText(`كل ${m.hrs || 8} ساعات · ${modeStr} · آخر جرعة: ${lastStr}`, w - 60, y + 56)
      y += 84
    })
  }

  // Optional Section: Recent Fever Readings
  if (recentFevers.length > 0) {
    y += 8
    ctx.fillStyle = '#123F46'
    ctx.font = `800 20px ${RAFEEQ_FONT_FAMILY}`
    ctx.fillText(`🌡️ آخر قياسات الحرارة المسجلة`, w - 36, y)
    y += 16
    drawRoundedRect(ctx, 36, y, w - 72, 54, 14)
    ctx.fillStyle = '#FFFBEB'
    ctx.fill()
    ctx.strokeStyle = '#FDE68A'
    ctx.lineWidth = 1.5
    ctx.stroke()
    ctx.fillStyle = '#92400E'
    ctx.font = `700 16px ${RAFEEQ_FONT_FAMILY}`
    const fSummary = recentFevers.map(f => `${f.temp}°C (${new Date(f.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })})`).join('  ·  ')
    ctx.fillText(fSummary, w - 56, y + 34)
    y += 70
  }

  // Section 2: Upcoming Vaccinations — ONLY rendered for children (never for adults!)
  if (!isAdult) {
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

// 2. Government Service Summary Card (قسم ورقك — مشاركة خلاصة المصلحة كصورة)
export async function generateServiceSummaryCardPng(service = {}) {
  await ensureFontsReady()
  const w = 960
  const docs = Array.isArray(service.docs) ? service.docs.slice(0, 7) : []
  const steps = Array.isArray(service.steps) ? service.steps.slice(0, 5) : []
  const h = Math.max(660, 220 + docs.length * 42 + steps.length * 42 + 170)

  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = '#F7F8F4'
  ctx.fillRect(0, 0, w, h)

  drawBrandedHeader(ctx, w, {
    badge: 'دليل المصالح الحكومية الموثق · تطبيق رفيق',
    title: service.name || 'خدمة حكومية',
    subtitle: `المصدر: ${service.source || 'بوابة مصر الرقمية'} · أونلاين: ${service.online || 'متاح'}`
  })

  let y = 186
  ctx.direction = 'rtl'
  ctx.textAlign = 'right'

  // Section 1: Required Documents
  ctx.fillStyle = '#123F46'
  ctx.font = `800 21px ${RAFEEQ_FONT_FAMILY}`
  ctx.fillText(`📋 الأوراق والمستندات المطلوبة (${docs.length})`, w - 36, y)
  y += 16

  const docsBoxH = Math.max(64, docs.length * 38 + 24)
  drawRoundedRect(ctx, 36, y, w - 72, docsBoxH, 16)
  ctx.fillStyle = '#FFFFFF'
  ctx.fill()
  ctx.strokeStyle = '#BDE5D9'
  ctx.lineWidth = 2
  ctx.stroke()

  let dy = y + 32
  docs.forEach((d, idx) => {
    ctx.fillStyle = '#0B2529'
    ctx.font = `700 16px ${RAFEEQ_FONT_FAMILY}`
    ctx.fillText(`${idx + 1}. ${String(d).slice(0, 78)}`, w - 58, dy)
    dy += 36
  })
  y += docsBoxH + 22

  // Section 2: Steps
  if (steps.length > 0) {
    ctx.fillStyle = '#123F46'
    ctx.font = `800 21px ${RAFEEQ_FONT_FAMILY}`
    ctx.fillText(`⚡ خطوات التنفيذ السريعة`, w - 36, y)
    y += 16

    const stepsBoxH = steps.length * 38 + 24
    drawRoundedRect(ctx, 36, y, w - 72, stepsBoxH, 16)
    ctx.fillStyle = '#FFFFFF'
    ctx.fill()
    ctx.strokeStyle = '#DCE6E2'
    ctx.lineWidth = 1.5
    ctx.stroke()

    let sy = y + 32
    steps.forEach((s, idx) => {
      ctx.fillStyle = '#334155'
      ctx.font = `600 16px ${RAFEEQ_FONT_FAMILY}`
      ctx.fillText(`• الخطوة ${idx + 1}: ${String(s).slice(0, 76)}`, w - 58, sy)
      sy += 36
    })
  }

  drawBrandedFooter(ctx, w, h, `دليل ${service.name || 'المصالح الحكومية'} · حمّل تطبيق رفيق مجاناً`)
  return new Promise(resolve => canvas.toBlob(blob => resolve(blob), 'image/png'))
}

// 3. Transit Route Summary Card (قسم المواصلات — مشاركة بطاقة المشوار كصورة)
export async function generateTransitRouteCardPng({ title = 'مسار مشوارك من رفيق', from = '', to = '', price = '', stationsCount = '', mins = '', note = '', modeLabel = 'مترو القاهرة الكبرى' }) {
  await ensureFontsReady()
  const w = 960
  const h = 580
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = '#F7F8F4'
  ctx.fillRect(0, 0, w, h)

  drawBrandedHeader(ctx, w, {
    badge: `دليل المواصلات الذكي · ${modeLabel}`,
    title: `${from}  ←  ${to}`,
    subtitle: title
  })

  let y = 186
  // 3 KPI boxes (Fare, Stations, Time)
  const boxW = (w - 96) / 3
  const kpis = [
    { label: 'سعر التذكرة التقريبي', val: `${price || '—'} ج.م`, bg: '#FFFBEB', border: '#F4B942', color: '#92400E' },
    { label: 'عدد المحطات', val: `${stationsCount || '—'} محطة`, bg: '#FFFFFF', border: '#BDE5D9', color: '#123F46' },
    { label: 'الزمن المتوقع', val: `~${mins || '—'} دقيقة`, bg: '#FFFFFF', border: '#BDE5D9', color: '#168B78' }
  ]
  kpis.forEach((k, i) => {
    const bx = w - 36 - (i + 1) * boxW - i * 12
    drawRoundedRect(ctx, bx, y, boxW, 110, 18)
    ctx.fillStyle = k.bg
    ctx.fill()
    ctx.strokeStyle = k.border
    ctx.lineWidth = 2
    ctx.stroke()

    ctx.direction = 'rtl'
    ctx.textAlign = 'center'
    ctx.fillStyle = '#64748B'
    ctx.font = `700 15px ${RAFEEQ_FONT_FAMILY}`
    ctx.fillText(k.label, bx + boxW / 2, y + 38)

    ctx.fillStyle = k.color
    ctx.font = `800 28px ${RAFEEQ_FONT_FAMILY}`
    ctx.fillText(k.val, bx + boxW / 2, y + 82)
  })

  y += 136
  drawRoundedRect(ctx, 36, y, w - 72, 145, 18)
  ctx.fillStyle = '#FFFFFF'
  ctx.fill()
  ctx.strokeStyle = '#DCE6E2'
  ctx.lineWidth = 1.5
  ctx.stroke()

  ctx.direction = 'rtl'
  ctx.textAlign = 'right'
  ctx.fillStyle = '#123F46'
  ctx.font = `800 20px ${RAFEEQ_FONT_FAMILY}`
  ctx.fillText('🧭 تفاصيل التحرك والتبديل:', w - 58, y + 40)

  ctx.fillStyle = '#334155'
  ctx.font = `600 17px ${RAFEEQ_FONT_FAMILY}`
  const lines = wrapRtlLines(ctx, note || `اركب من محطة ${from} حتى محطة ${to}. راجع خريطة المسار داخل تطبيق رفيق.`, w - 120)
  lines.slice(0, 3).forEach((ln, idx) => {
    ctx.fillText(ln, w - 58, y + 76 + idx * 30)
  })

  drawBrandedFooter(ctx, w, h, 'حاسبة مواصلات رفيق (مترو · ترددي BRT · مونوريل · قطارات)')
  return new Promise(resolve => canvas.toBlob(blob => resolve(blob), 'image/png'))
}

// 4. Official 1080x1080 Social Media Post Card (لوحة الإدارة ورادار التغييرات)
export async function generateSocialPostCardPng({ tag = 'تحديث رسمي · رفيق', title = '', body = '' }) {
  await ensureFontsReady()
  const w = 1080
  const h = 1080
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')

  const grd = ctx.createLinearGradient(0, 0, w, h)
  grd.addColorStop(0, '#0B2529')
  grd.addColorStop(0.55, '#123F46')
  grd.addColorStop(1, '#168B78')
  ctx.fillStyle = grd
  ctx.fillRect(0, 0, w, h)

  // Subtle geometric rings
  ctx.fillStyle = 'rgba(255,255,255,0.05)'
  ctx.beginPath(); ctx.arc(160, 200, 260, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath(); ctx.arc(940, 820, 220, 0, Math.PI * 2); ctx.fill()

  // Top Header Lockup with Official Rafeeq Logo
  drawRafeeqBrandLogo(ctx, w - 168, 72, 96)
  ctx.direction = 'rtl'
  ctx.textAlign = 'right'
  ctx.fillStyle = '#F7F8F4'
  ctx.font = `800 38px ${RAFEEQ_FONT_FAMILY}`
  ctx.fillText('رفيق · Rafeeq', w - 186, 122)
  ctx.fillStyle = '#BDE5D9'
  ctx.font = `600 22px ${RAFEEQ_FONT_FAMILY}`
  ctx.fillText('معاك في كل خطوة · الدليل اليومي للمصريين', w - 186, 158)

  // Tag pill
  drawRoundedRect(ctx, w - 420, 215, 348, 56, 28)
  ctx.fillStyle = 'rgba(244, 185, 66, 0.18)'
  ctx.fill()
  ctx.strokeStyle = '#F4B942'
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.fillStyle = '#F4B942'
  ctx.font = `800 24px ${RAFEEQ_FONT_FAMILY}`
  ctx.fillText(String(tag || 'تحديث من رفيق').slice(0, 32), w - 96, 252)

  // Main Card Surface
  drawRoundedRect(ctx, 72, 305, w - 144, 560, 32)
  ctx.fillStyle = 'rgba(247, 248, 244, 0.97)'
  ctx.fill()
  ctx.strokeStyle = '#F4B942'
  ctx.lineWidth = 3
  ctx.stroke()

  // Title inside card
  ctx.fillStyle = '#0B2529'
  ctx.font = `800 44px ${RAFEEQ_FONT_FAMILY}`
  const titleLines = wrapRtlLines(ctx, title || 'تحديث جديد في تطبيق رفيق', w - 240)
  let ty = 390
  titleLines.slice(0, 2).forEach(ln => {
    ctx.fillText(ln, w - 120, ty)
    ty += 62
  })

  // Divider line
  ctx.fillStyle = '#168B78'
  ctx.fillRect(w - 320, ty - 24, 200, 5)
  ty += 34

  // Body lines inside card
  ctx.fillStyle = '#334155'
  ctx.font = `600 30px ${RAFEEQ_FONT_FAMILY}`
  const bodyLines = wrapRtlLines(ctx, body || '', w - 240)
  bodyLines.slice(0, 6).forEach(ln => {
    ctx.fillText(ln, w - 120, ty)
    ty += 52
  })

  // Bottom Gold Call-to-Action Bar with Official Link
  drawRoundedRect(ctx, 72, 910, w - 144, 104, 26)
  ctx.fillStyle = '#F4B942'
  ctx.fill()

  drawRafeeqBrandLogo(ctx, w - 168, 926, 72)
  ctx.direction = 'rtl'
  ctx.textAlign = 'right'
  ctx.fillStyle = '#0B2529'
  ctx.font = `800 28px ${RAFEEQ_FONT_FAMILY}`
  ctx.fillText('حمّل تطبيق رفيق أو افتحه الآن مجاناً:', w - 186, 958)
  ctx.direction = 'ltr'
  ctx.textAlign = 'left'
  ctx.fillStyle = '#0B2529'
  ctx.font = `800 28px ${RAFEEQ_FONT_FAMILY}`
  ctx.fillText(RAFEEQ_OFFICIAL_URL, 108, 972)

  return new Promise(resolve => canvas.toBlob(blob => resolve(blob), 'image/png'))
}

async function generateBrandedCardPng({ badge = '', title = '', subtitle = '', sections = [], footerNote = '', background = '#F7F8F4' } = {}) {
  await ensureFontsReady()
  const w = 960
  const maxTextW = w - 72 - 44
  const measure = document.createElement('canvas').getContext('2d')
  measure.font = `700 20px ${RAFEEQ_FONT_FAMILY}`
  const blocks = sections.map(sec => {
    const lines = []
    ;(sec.lines || []).forEach(l => wrapRtlLines(measure, l, maxTextW).forEach(x => lines.push(x)))
    return { ...sec, wrapped: lines }
  })
  const lineH = 34
  let h = 156 + 30
  blocks.forEach(b => { h += 36 + Math.max(1, b.wrapped.length) * lineH + 40 })
  h += 74 + 20
  h = Math.max(h, 600)

  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = background
  ctx.fillRect(0, 0, w, h)
  drawBrandedHeader(ctx, w, { badge, title, subtitle })

  let y = 186
  ctx.direction = 'rtl'
  ctx.textAlign = 'right'
  blocks.forEach(b => {
    ctx.fillStyle = b.tone || '#123F46'
    ctx.font = `800 21px ${RAFEEQ_FONT_FAMILY}`
    ctx.fillText(b.heading || '', w - 36, y + 4)
    y += 16
    const boxH = Math.max(1, b.wrapped.length) * lineH + 28
    drawRoundedRect(ctx, 36, y, w - 72, boxH, 16)
    ctx.fillStyle = '#FFFFFF'
    ctx.fill()
    ctx.strokeStyle = '#BDE5D9'
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.fillStyle = '#0B2529'
    ctx.font = `700 20px ${RAFEEQ_FONT_FAMILY}`
    b.wrapped.forEach((ln, i) => ctx.fillText(ln, w - 58, y + 36 + i * lineH))
    y += boxH + 24
  })

  drawBrandedFooter(ctx, w, h, footerNote || undefined)
  return new Promise(resolve => canvas.toBlob(blob => resolve(blob), 'image/png'))
}

export async function generateDhikrCardPng({ category: categoryArg, cat, text = '', ref = '', count = 1 } = {}) {
  const category = categoryArg || cat || 'أذكار وأدعية رفيق'
  return generateBrandedCardPng({
    badge: '📿 ' + (category || 'حصن المسلم — رفيق'),
    title: category || 'أذكار وأدعية رفيق',
    subtitle: ref ? `المصدر: ${ref}` : 'من صحيح الأذكار والأدعية النبوية',
    sections: [
      {
        heading: '📖 نص الذكر / الدعاء',
        tone: '#123F46',
        lines: [String(text || '').trim()]
      },
      {
        heading: '✨ عدد التكرار والمصدر',
        tone: '#168B78',
        lines: [
          `• عدد المرات: ${Number(count) > 1 ? count + ' مرات' : 'مرة واحدة'}`,
          ref ? `• التخريج / المصدر: ${ref}` : '• حصن المسلم من أذكار الكتاب والسنة'
        ]
      }
    ],
    footerNote: 'تطبيق رفيق — مصحف أوفلاين، مواقيت الصلاة، وأذكار حصن المسلم'
  })
}

export function generateStudioCardPng(template) {
  const colors=CARD_PALETTES[template.palette]||CARD_PALETTES.nile
  return generateBrandedCardPng({ badge:'رفيق | Rafeeq', title:template.title,
    background:colors.background, sections:[{ heading:'بطاقة رفيق', tone:colors.accent, lines:[template.body] }],
    footerNote:'رفيق | Rafeeq'
  })
}
