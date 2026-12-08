import { drawRafeeqBrandLogo, RAFEEQ_FONT_FAMILY, RAFEEQ_OFFICIAL_URL } from './familyCard.js'
import { validateSpec } from './shareCardSpecs.js'

const W = 1080
const FONT = RAFEEQ_FONT_FAMILY

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath()
  if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2))
  else ctx.rect(x, y, w, h)
}

async function fontsReady() {
  try {
    if (document.fonts) {
      await Promise.all(['800 38px', '600 30px'].map(f => document.fonts.load(`${f} ${FONT}`, 'مواعيد 0123456789 ص م abc')))
      await document.fonts.ready
    }
  } catch { /* system font fallback is fine */ }
}

function fit(ctx, text, maxW) {
  if (ctx.measureText(text).width <= maxW) return text
  let t = text
  while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1)
  return t + '…'
}

function lines(ctx, text, maxW, maxLines) {
  const words = String(text).split(' ')
  const out = []
  let cur = ''
  for (const w of words) {
    const next = cur ? cur + ' ' + w : w
    if (ctx.measureText(next).width <= maxW || !cur) cur = next
    else { out.push(cur); cur = w }
  }
  if (cur) out.push(cur)
  if (out.length > maxLines) { out.length = maxLines; out[maxLines - 1] = fit(ctx, out[maxLines - 1] + '…', maxW) }
  return out
}

// The height of the card and the place of its CTA strip come from what was measured, not from fixed reserves. A
// two-line title used to run under the strip (the title block grew but the height did not), and a short card left a
// dead band above the strip because 240px was reserved for a footer that is often one line or none.
const STRIP_H = 100
const STRIP_GAP = 40
const BOTTOM_PAD = 40

export function planInfoCard({ titleLines = 1, subtitle = false, rowHeights = [], truncated = false, footnoteCount = 0 } = {}) {
  const titleTop = 230
  const bodyTop = titleTop + Math.max(1, titleLines) * 68 + (subtitle ? 44 : 0) + 10
  const afterRows = bodyTop + rowHeights.reduce((a, h) => a + h + 16, 0)
  const afterTruncated = afterRows + (truncated ? 40 : 0)
  const footnoteTop = afterTruncated + (footnoteCount ? 36 : 0)
  const stripTop = footnoteTop + footnoteCount * 34 + STRIP_GAP
  return { height: stripTop + STRIP_H + BOTTOM_PAD, titleTop, bodyTop, afterRows, afterTruncated, footnoteTop, stripTop }
}

// Dark 1080-wide card. Returns a PNG Blob, or null when the spec is not renderable.
export async function generateInfoCardPng(input) {
  const v = validateSpec(input)
  if (!v.ok) return null
  const spec = v.spec
  await fontsReady()
  const probe = document.createElement('canvas').getContext('2d')
  probe.direction = 'rtl'
  probe.font = `700 32px ${FONT}`
  const numbered = spec.rows.some(r => r.numbered)
  const prepared = spec.rows.map(r => {
    const ls = numbered ? lines(probe, r.label, 760, 3) : [fit(probe, r.label, 520)]
    return { ...r, ls, h: numbered ? Math.max(92, 40 + ls.length * 44) : 96 }
  })
  const pad = 72
  probe.font = `800 52px ${FONT}`
  const titleLines = lines(probe, spec.title, W - pad * 2, 2)
  const fn = [].concat(spec.footnote || []).filter(Boolean)
  const plan = planInfoCard({ titleLines: titleLines.length, subtitle: !!spec.subtitle, rowHeights: prepared.map(r => r.h), truncated: !!spec.truncated, footnoteCount: fn.length })
  const H = plan.height
  const c = document.createElement('canvas')
  c.width = W; c.height = H
  const ctx = c.getContext('2d')
  const g = ctx.createLinearGradient(0, 0, W, H)
  g.addColorStop(0, '#0B2529'); g.addColorStop(0.6, '#123F46'); g.addColorStop(1, '#0F5C52')
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = 'rgba(255,255,255,0.04)'
  ctx.beginPath(); ctx.arc(120, 140, 240, 0, Math.PI * 2); ctx.fill()
  ctx.direction = 'rtl'; ctx.textAlign = 'right'
  drawRafeeqBrandLogo(ctx, W - pad - 72, 64, 72)
  ctx.fillStyle = '#F7F8F4'; ctx.font = `800 36px ${FONT}`
  ctx.fillText('رفيق', W - pad - 90, 112)
  // tag pill on the left
  const tag = String(spec.tag || '').slice(0, 24)
  if (tag) {
    ctx.font = `800 26px ${FONT}`
    const tw = ctx.measureText(tag).width + 48
    rr(ctx, pad, 66, tw, 56, 28); ctx.fillStyle = 'rgba(244,185,66,0.16)'; ctx.fill()
    ctx.strokeStyle = '#F4B942'; ctx.lineWidth = 2; ctx.stroke()
    ctx.fillStyle = '#F4B942'; ctx.textAlign = 'center'; ctx.fillText(tag, pad + tw / 2, 104); ctx.textAlign = 'right'
  }
  ctx.fillStyle = '#FFFFFF'; ctx.font = `800 52px ${FONT}`
  let y = plan.titleTop
  titleLines.forEach(l => { ctx.fillText(l, W - pad, y); y += 68 })
  if (spec.subtitle) { ctx.fillStyle = '#BDE5D9'; ctx.font = `600 28px ${FONT}`; ctx.fillText(fit(ctx, spec.subtitle, W - pad * 2), W - pad, y - 4) }
  y = plan.bodyTop
  prepared.forEach(r => {
    rr(ctx, pad, y, W - pad * 2, r.h, 26); ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fill()
    if (r.numbered) {
      ctx.fillStyle = '#F4B942'; ctx.beginPath(); ctx.arc(W - pad - 52, y + r.h / 2, 26, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#0B2529'; ctx.textAlign = 'center'; ctx.font = `800 28px ${FONT}`; ctx.fillText(r.value, W - pad - 52, y + r.h / 2 + 10); ctx.textAlign = 'right'
      ctx.fillStyle = '#F7F8F4'; ctx.font = `700 32px ${FONT}`
      r.ls.forEach((l, i) => ctx.fillText(l, W - pad - 96, y + r.h / 2 + 12 - (r.ls.length - 1) * 22 + i * 44))
    } else {
      ctx.fillStyle = '#F7F8F4'; ctx.font = `700 34px ${FONT}`
      ctx.fillText(r.ls[0], W - pad - 32, y + 60)
      ctx.direction = 'ltr'; ctx.textAlign = 'left'
      ctx.fillStyle = '#F4B942'; ctx.font = `800 38px ${FONT}`
      ctx.fillText(r.value, pad + 32, y + 62)
      ctx.direction = 'rtl'; ctx.textAlign = 'right'
    }
    y += r.h + 16
  })
  if (spec.truncated) { ctx.fillStyle = '#BDE5D9'; ctx.font = `600 24px ${FONT}`; ctx.fillText('والباقي جوه التطبيق', W - pad, plan.afterRows + 30) }
  ctx.fillStyle = '#9FC9BC'; ctx.font = `600 24px ${FONT}`
  fn.forEach((l, i) => ctx.fillText(fit(ctx, l, W - pad * 2), W - pad, plan.footnoteTop + i * 34))
  const fy = plan.stripTop
  rr(ctx, pad, fy, W - pad * 2, 100, 26); ctx.fillStyle = '#F4B942'; ctx.fill()
  drawRafeeqBrandLogo(ctx, W - pad - 90, fy + 14, 72)
  ctx.fillStyle = '#0B2529'; ctx.font = `800 28px ${FONT}`; ctx.textAlign = 'right'
  ctx.fillText('حمّل رفيق مجاناً', W - pad - 106, fy + 62)
  ctx.direction = 'ltr'; ctx.textAlign = 'left'; ctx.font = `800 26px ${FONT}`
  ctx.fillText(RAFEEQ_OFFICIAL_URL.replace(/^https:\/\//, '').replace(/\/$/, ''), pad + 28, fy + 62)
  return new Promise(res => c.toBlob(res, 'image/png'))
}
