// A Pro name colour is picked against a light card, but the profile header is the palette's deep tone in every
// appearance and every theme. Lift the colour's lightness, keeping its hue, until it clears AA on that background,
// so the same choice reads the same everywhere instead of going muddy on the dark header.

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i

export function parseHex(hex) {
  if (typeof hex !== 'string' || !HEX.test(hex.trim())) return null
  let h = hex.trim().slice(1)
  if (h.length === 3) h = h.split('').map(c => c + c).join('')
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
}

export function toHex(rgb) {
  return '#' + rgb.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')
}

function channel(v) {
  const s = v / 255
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
}

export function luminance(rgb) {
  return 0.2126 * channel(rgb[0]) + 0.7152 * channel(rgb[1]) + 0.0722 * channel(rgb[2])
}

export function contrast(a, b) {
  const la = luminance(a), lb = luminance(b)
  const hi = Math.max(la, lb), lo = Math.min(la, lb)
  return (hi + 0.05) / (lo + 0.05)
}

// 4.6 rather than 4.5: the header sits behind a glow on Pro names, and a hair of headroom costs nothing.
export function liftForDark(hex, bgHex, min = 4.6) {
  const fg = parseHex(hex)
  const bg = parseHex(bgHex)
  if (!fg) return hex
  if (!bg) return hex
  if (contrast(fg, bg) >= min) return hex
  for (let t = 0.04; t <= 1.0001; t += 0.04) {
    const lifted = fg.map(v => v + (255 - v) * t)
    if (contrast(lifted, bg) >= min) return toHex(lifted)
  }
  return '#FFFFFF'
}

// The deep tone of whichever palette is on, read from the live CSS variable so the lift matches the theme.
export function nileHex(fallback = '#123F46') {
  try {
    const raw = getComputedStyle(document.documentElement).getPropertyValue('--c-nile').trim()
    const parts = raw.split(/[\s,]+/).map(Number)
    if (parts.length === 3 && parts.every(n => Number.isFinite(n))) return toHex(parts)
  } catch {}
  return fallback
}
