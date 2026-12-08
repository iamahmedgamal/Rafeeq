import {METRO_MAP_PIXELS, METRO_MAP_SIZE} from '../data/metroMapPixels.js'

// The drawing carries a marker for every station on lines 1, 2 and 3, and none at all for line 4. These helpers
// turn a solved route into what the overlay draws, and say plainly when the drawing cannot carry part of it,
// because a line that quietly skips a station is its own kind of wrong answer.
const PIXELS = new Map()
for (const list of Object.values(METRO_MAP_PIXELS)) for (const [name, x, y] of list) PIXELS.set(name, {x, y})

export const LINE_INK = {line1: '#00518f', line2: '#c02d36', line3: '#00af94', line4: '#8b5cf6'}

export const stationPixel = name => PIXELS.get(name) || null

export function routeOnMap(steps) {
  const path = (steps || []).map(step => ({...step, pixel: stationPixel(step.station)}))
  const segments = []
  const missing = []
  for (let i = 0; i < path.length; i++) {
    if (!path[i].pixel) { if (!missing.includes(path[i].station)) missing.push(path[i].station); continue }
    const next = path[i + 1]
    if (next && next.pixel) segments.push({line: next.line || path[i].line, from: path[i].pixel, to: next.pixel})
  }
  return {
    path,
    segments,
    missing,
    board: path[0] || null,
    alight: path.length > 1 ? path[path.length - 1] : null,
    line4: path.some(step => step.line === 'line4') || (path[0]?.line === 'line4'),
  }
}

// Centring a station means moving its distance from the image centre, multiplied by the zoom, in the opposite
// direction. The wrapper is measured in layout pixels, so the transform never feeds back into the maths.
export function focusPan(name, {width, height, zoom}) {
  const pixel = stationPixel(name)
  if (!pixel || !width || !height || !zoom) return {x: 0, y: 0}
  const dx = (pixel.x / METRO_MAP_SIZE.width - 0.5) * width * zoom
  const dy = (pixel.y / METRO_MAP_SIZE.height - 0.5) * height * zoom
  return {x: Math.round(-dx), y: Math.round(-dy)}
}
