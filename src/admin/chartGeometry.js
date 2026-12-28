// Pure line-chart geometry for the dashboard. No React, no Firebase, no DOM: everything here
// can be checked in node, which is what the tests do. Coordinates are in the same 640-wide
// viewBox the column chart uses, so the two charts line up when they sit in one card stack.

export const CHART_W = 640

// Axis labels should read at this size on screen, not in viewBox units.
export const LABEL_PX = 12


/**
 * The svg is drawn in a 640-wide viewBox and scaled to the card, so a label written as
 * 10 user units lands at about 5 px on a phone. This turns the measured card width back
 * into the user units that render at `labelPx`, and widens the left and bottom padding so
 * the bigger labels still fit instead of being clipped.
 */
export function chartText(width, opts = {}) {
  const { labelPx = LABEL_PX, tickLabels = [], height = 168, padX = 4 } = opts
  const rendered = Number.isFinite(width) && width > 0 ? width : CHART_W
  const fontSize = round((labelPx * CHART_W) / rendered)
  const longest = tickLabels.reduce((n, t) => Math.max(n, String(t).length), 1)
  const padL = round(Math.max(30, longest * 0.62 * fontSize + 10))
  const padB = round(Math.max(22, fontSize * 1.35))
  // the top tick label is drawn above its gridline, so the plot needs headroom for it too
  const padT = round(Math.max(10, fontSize * 0.9))
  const plotW = CHART_W - padL - padX
  const step = plotW / Math.max(1, opts.points ? opts.points - 1 : 29)
  const labelW = round(5 * 0.62 * fontSize)
  return { fontSize, padL, padB, padT, height, plotW, step, labelW, fits: labelW < step * 5 }
}


/**
 * Date labels that actually fit. Every label is centred on its dot but pulled back inside the
 * viewBox first, so the first and last day are not clipped. Candidates are then taken in order
 * and each one is kept only when it clears the last kept label; the final day always wins, so a
 * label that would collide with it gives way instead. Without this a phone-width chart draws
 * 11-06 and 11-11 on top of each other.
 */
export function labelBox(dot, labelWidth) {
  const x = dot.labelX
  return [x - labelWidth / 2, x + labelWidth / 2]
}

export function fittedLabels(dots, opts = {}) {
  const { labelWidth = 0, minGap = 6 } = opts
  const count = dots.length
  if (!count) return []
  const keep = []
  for (const i of tickIndices(count)) {
    const [left] = labelBox(dots[i], labelWidth)
    if (!keep.length) { keep.push(i); continue }
    const [, prevRight] = labelBox(dots[keep[keep.length - 1]], labelWidth)
    if (left >= prevRight + minGap) keep.push(i)
  }
  const last = count - 1
  if (count > 1 && !keep.includes(last)) {
    while (keep.length && labelBox(dots[last], labelWidth)[0] < labelBox(dots[keep[keep.length - 1]], labelWidth)[1] + minGap) keep.pop()
    keep.push(last)
  }
  return keep
}

/**
 * Turns a daily series into polyline points and dot centres.
 * `data` is the shape dailySeries() already returns: [{ x: '2026-12-02', y: 12 }, ...].
 * Values that are missing or not finite are dropped, not turned into zero, because a gap in
 * the record is not the same as a day with no activity.
 */
export function lineGeometry(data, opts = {}) {
  const { height = 168, width = CHART_W, padX = 4, labelText = null } = opts
  const rows = (Array.isArray(data) ? data : [])
    .filter(d => d && typeof d.x !== 'undefined' && Number.isFinite(d.y))
  const max = Math.max(1, ...rows.map(d => d.y))
  const ticks = [...new Set([0, Math.ceil(max / 2), max])]
  const text = chartText(width, { tickLabels: ticks.map(t => fmtTick(t)), height, padX, points: rows.length })
  const { padL, padB, padT, fontSize } = text
  if (!rows.length) {
    return { empty: true, points: '', dots: [], max: 0, ticks: [], width: CHART_W, height, padL, padB, padT, padX, fontSize, text }
  }
  const plotW = CHART_W - padL - padX
  const plotH = height - padT - padB
  const step = rows.length > 1 ? plotW / (rows.length - 1) : 0
  const y = v => padT + plotH * (1 - v / max)
  // The first and last label are centred on their dot, so half of a label hangs past it. Clamping by the
  // tick width let the newest date — the one that matters most — run off the card edge. Measure the label
  // text the caller actually prints and clamp by that.
  const labelChars = labelText ? rows.reduce((max, d) => Math.max(max, String(labelText(d) || '').length), 0) : 0
  const dateLabelW = labelChars ? Math.round(labelChars * fontSize * 0.58) : 0
  const half = Math.max(text.labelW, dateLabelW) / 2 + 2
  const clampX = v => Math.min(Math.max(v, half), CHART_W - padX - half)
  const dots = rows.map((d, i) => {
    const x = rows.length > 1 ? padL + i * step : padL + plotW / 2
    return { key: String(d.x), value: d.y, x, y: y(d.y), labelX: round(clampX(x)) }
  })
  return {
    empty: false,
    fontSize,
    text,
    dateLabelW,
    points: dots.map(d => `${round(d.x)},${round(d.y)}`).join(' '),
    dots,
    max,
    ticks,
    width: CHART_W,
    height,
    padL,
    padB,
    padT,
    padX,
    y: v => y(v),
  }
}

function fmtTick(n) {
  return Number(n).toLocaleString('en-US')
}

function round(n) {
  return Math.round(n * 100) / 100
}

/** Label indices that fit without crowding: at most six, always including the last day. */
export function tickIndices(count, maxTicks = 6) {
  if (!Number.isFinite(count) || count <= 0) return []
  if (count <= maxTicks) return Array.from({ length: count }, (_, i) => i)
  const stride = Math.ceil(count / maxTicks)
  const out = []
  for (let i = 0; i < count; i += stride) out.push(i)
  if (out[out.length - 1] !== count - 1) out.push(count - 1)
  return out
}
