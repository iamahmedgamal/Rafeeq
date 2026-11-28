import { toLatinDigits } from './fees.js'
import { SITE_HOST } from './apiBase.js'
import { generateStudioCardPng } from './studioCardImage.js'
export { generateStudioCardPng } from './studioCardImage.js'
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
  const words = toLatinDigits(text).trim().split(/\s+/).filter(Boolean)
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

  // Official Rafeeq Logo on the right (RTL start)
  drawRafeeqBrandLogo(ctx, w - 104, 28, 68)

  ctx.direction = 'rtl'
  ctx.textAlign = 'right'
  ctx.fillStyle = '#F4B942'
  ctx.font = `700 16px ${RAFEEQ_FONT_FAMILY}`
  ctx.fillText(toLatinDigits(badge), w - 136, 40, w - 192)

  ctx.fillStyle = '#F7F8F4'
  ctx.font = `800 27px ${RAFEEQ_FONT_FAMILY}`
  const titleLines = wrapRtlLines(ctx, title, w - 192)
  const shown = titleLines.length > 2 ? [titleLines[0], titleLines.slice(1).join(' ')] : titleLines
  shown.forEach((line, i) => ctx.fillText(line, w - 136, 73 + i * 32, w - 192))

  ctx.fillStyle = '#BDE5D9'
  ctx.font = `600 17px ${RAFEEQ_FONT_FAMILY}`
  ctx.fillText(toLatinDigits(subtitle), w - 136, 135, w - 192)
}

function drawBrandedFooter(ctx, w, h, note = 'رفيق — معاك في كل خطوة') {
  const y = h - 82
  ctx.fillStyle = '#0B2529'
  ctx.fillRect(0, y, w, 82)
  ctx.fillStyle = '#F4B942'
  ctx.fillRect(0, y, w, 4)
  drawRafeeqBrandLogo(ctx, w - 80, y + 19, 44)
  ctx.direction = 'rtl'
  ctx.textAlign = 'right'
  ctx.fillStyle = '#F7F8F4'
  ctx.font = `700 16px ${RAFEEQ_FONT_FAMILY}`
  ctx.fillText(toLatinDigits(note), w - 96, y + 34, w - 132)
  ctx.direction = 'ltr'
  ctx.textAlign = 'right'
  ctx.fillStyle = '#BDE5D9'
  ctx.font = `600 14px ${RAFEEQ_FONT_FAMILY}`
  ctx.fillText(SITE_HOST, w - 96, y + 58, w - 132)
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
    <div style="background:#fff;border-radius:24px;max-width:640px;width:100%;max-height:min(90vh, 90dvh);display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,0.35);">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;border-bottom:1px solid #e2e8f0;font-family:Alexandria,sans-serif;">
        <strong style="min-width:0;overflow-wrap:anywhere;font-size:13px;color:#0B2529;">${String(title || 'بطاقة رفيق').replace(/</g, '&lt;')}</strong>
        <button id="rfq-png-close" style="flex:none;white-space:nowrap;min-height:40px;background:#f1f5f9;border:none;border-radius:10px;padding:6px 12px;font-size:12px;font-weight:700;color:#0B2529;cursor:pointer;">إغلاق</button>
      </div>
      <div style="padding:12px;min-height:0;overflow:auto;background:#F7F8F4;">
        <img src="${dataUrl}" alt="Rafeeq Card" style="max-width:100%;width:auto;height:auto;max-height:60dvh;object-fit:contain;margin:auto;border-radius:12px;display:block;box-shadow:0 4px 16px rgba(0,0,0,0.08);" />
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

export async function shareOrDownloadPngBlob(blob, filename = 'rafeeq-card.png', title = 'بطاقة من تطبيق رفيق', {preview=false}={}) {
  if (!blob) return false
  try {
    const file = new File([blob], filename, { type: 'image/png' })
    if (!preview && typeof navigator !== 'undefined' && navigator.canShare && navigator.canShare({ files: [file] })) {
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

// 2. Government Service Summary Card (قسم ورقك — مشاركة خلاصة المصلحة كصورة)
export async function generateServiceSummaryCardPng(service = {}) {
  await ensureFontsReady()
  const w = 960
  const canvas = document.createElement('canvas')
  canvas.width = w
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const rowFont = `600 20px ${RAFEEQ_FONT_FAMILY}`
  ctx.font = rowFont
  const groups = [
    { title: service.detailsTitle || 'الأوراق والمستندات المطلوبة', items: service.docs, limit: 7 },
    { title: service.stepsTitle || 'خطوات التنفيذ', items: service.steps, limit: 5 },
  ].filter(group => Array.isArray(group.items) && group.items.some(Boolean)).map(group => {
    const rows = group.items.filter(Boolean).slice(0, group.limit).map(item => wrapRtlLines(ctx, item, w - 144))
    return { title: group.title, rows, height: 60 + rows.reduce((total, lines) => total + lines.length * 31 + 10, 0) }
  })
  const h = 282 + groups.reduce((total, group) => total + group.height + 20, 0)
  canvas.height = h
  ctx.fillStyle = '#F7F8F4'
  ctx.fillRect(0, 0, w, h)
  drawBrandedHeader(ctx, w, {
    badge: service.badge || 'دليل الخدمات · رفيق',
    title: service.name || 'خدمة حكومية',
    subtitle: service.subtitle || [service.source && `المصدر: ${service.source}`, service.online].filter(Boolean).join(' · '),
  })

  let y = 184
  ctx.direction = 'rtl'
  ctx.textAlign = 'right'
  for (const { title, rows, height } of groups) {
    drawRoundedRect(ctx, 36, y, w - 72, height, 18)
    ctx.fillStyle = '#FFFFFF'
    ctx.fill()
    ctx.strokeStyle = '#DCE6E2'
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.fillStyle = '#123F46'
    ctx.font = `800 24px ${RAFEEQ_FONT_FAMILY}`
    ctx.fillText(title, w - 62, y + 42, w - 124)
    ctx.fillStyle = '#334155'
    ctx.font = rowFont
    let rowY = y + 78
    rows.forEach(lines => {
      ctx.fillText('•', w - 62, rowY)
      lines.forEach((line, index) => ctx.fillText(line, w - 88, rowY + 31 * index, w - 144))
      rowY += lines.length * 31 + 10
    })
    y += height + 20
  }
  drawBrandedFooter(ctx, w, h, 'رفيق | Rafeeq')
  return new Promise(resolve => canvas.toBlob(resolve, 'image/png'))
}

// 3. Transit Route Summary Card (قسم المواصلات — مشاركة بطاقة المشوار كصورة)
export async function generateTransitRouteCardPng({
  title = '', from = '', to = '', price, stationsCount, mins, duration, schedule, note = '',
  modeLabel = 'مترو القاهرة الكبرى', aspect = '16:9'
} = {}) {
  await ensureFontsReady()
  const sizes = {'1:1':[1080,1080], '4:5':[1080,1350], '9:16':[1080,1920], '16:9':[1440,810]}
  const [width,height] = sizes[aspect] || sizes['16:9']
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const w = 960
  const h = height * w / width
  ctx.scale(width / w, width / w)
  ctx.fillStyle = '#F7F8F4'
  ctx.fillRect(0, 0, w, h)
  drawBrandedHeader(ctx,w,{badge:modeLabel,title:[from,to].filter(Boolean).join(' ← ')||title,subtitle:title})
  const compact = h < 700
  const slots = [
    ['التذكرة', typeof price === 'number' ? `${price} ج.م` : price || 'السعر يحتاج تأكيدًا'],
    ['المحطات المسجّلة', stationsCount || '—'],
    schedule ? ['القيام والوصول', schedule] : ['مدة تقديرية', duration || (typeof mins === 'number' ? `${mins} دقيقة` : mins) || '—']
  ]
  const y = 174
  const boxW = compact ? 288 : 888
  slots.forEach(([label,value],i) => {
    const x = compact ? w - 36 - (i+1)*boxW - i*12 : 36
    const top = compact ? y : y+i*118
    drawRoundedRect(ctx,x,top,boxW,100,16)
    ctx.fillStyle = '#FFFFFF'
    ctx.fill()
    ctx.strokeStyle = '#DCE6E2'
    ctx.stroke()
    ctx.direction = 'rtl'
    ctx.textAlign = compact ? 'center' : 'right'
    const textX = compact ? x+boxW/2 : x+boxW-24
    ctx.fillStyle = '#475569'
    ctx.font = `700 18px ${RAFEEQ_FONT_FAMILY}`
    ctx.fillText(label,textX,top+30,boxW-42)
    ctx.fillStyle = '#123F46'
    ctx.font = `800 23px ${RAFEEQ_FONT_FAMILY}`
    const lines = wrapRtlLines(ctx,value,boxW-42)
    const display = lines.length > 2 ? [lines[0], lines.slice(1).join(' ')] : lines
    display.forEach((line,index) => ctx.fillText(line,textX,top+59+index*26,boxW-42))
  })

  const top = compact ? 299 : 530
  const footerStart = h-82
  ctx.textAlign = 'right'
  ctx.direction = 'rtl'
  ctx.fillStyle = '#123F46'
  ctx.font = `800 20px ${RAFEEQ_FONT_FAMILY}`
  ctx.fillStyle = '#334155'
  ctx.font = `600 19px ${RAFEEQ_FONT_FAMILY}`
  const lines = wrapRtlLines(ctx,note || 'راجع المشغّل قبل السفر.',888)
  const maxLines = Math.floor((footerStart-top-28)/28)
  const visible = lines.slice(0,maxLines)
  if (lines.length > maxLines && visible.length) visible[visible.length-1] += '…'
  // Balance the block inside the space the stat boxes leave, so the card does not
  // end in a band of empty paper.
  const usedHeight = 32 + visible.length * 28
  const shift = Math.max(0, Math.floor((footerStart - top - 16 - usedHeight) / 2))
  ctx.fillStyle = '#123F46'
  ctx.font = `800 20px ${RAFEEQ_FONT_FAMILY}`
  ctx.fillText('تفاصيل الرحلة',w-36,top+shift,888)
  ctx.fillStyle = '#334155'
  ctx.font = `600 19px ${RAFEEQ_FONT_FAMILY}`
  visible.forEach((line,i)=>ctx.fillText(line,w-36,top+shift+32+i*28,888))
  drawBrandedFooter(ctx,w,h,'رفيق | Rafeeq')
  return new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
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

export function generateDhikrCardPng({ text = '', ref = '', count = 1 } = {}) {
  const attribution=[ref, Number(count)>1?`${count} مرات`:''].filter(Boolean).join(' · ')
  return generateStudioCardPng({title:'',body:String(text).trim(),attribution,kind:'devotional'})
}
