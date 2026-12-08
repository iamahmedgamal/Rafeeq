// The landing already moves: the hero settles in on load, sections fade up as they reach the viewport, and the two
// hero phones breathe. What this adds is order. Every reveal is numbered inside its own group, so a list of cards,
// steps or FAQ rows arrives one after the other instead of all at once, and the CSS decides what each position does.
// Nothing here invents motion the device did not ask for: the styles live behind prefers-reduced-motion: no-preference
// and the reduced-motion branch in SiteLanding marks everything visible without calling this at all.
const STEP_MS = 70
const MAX_STEPS = 8

export function numberRevealGroups(root = document) {
  const groups = new Map()
  root.querySelectorAll('.rs-reveal').forEach(el => {
    const parent = el.parentElement || root
    const index = groups.get(parent) || 0
    groups.set(parent, index + 1)
    // The cap keeps a long list (the FAQ) from pushing its last row half a second behind the fold.
    el.style.setProperty('--rs-i', String(Math.min(index, MAX_STEPS)))
  })
}

export const REVEAL_STEP_MS = STEP_MS

// The two figures in the hero count up once, the first time they reach the viewport. The number is already in the
// markup, so a visitor without JavaScript reads the real figure; this only walks it from zero to that figure, and a
// device that asked for less motion never gets here at all.
export function startCounters(root = document, durationMs = 1200) {
  if (typeof IntersectionObserver === 'undefined' || typeof requestAnimationFrame === 'undefined') return () => {}
  const run = el => {
    if (el.dataset.rsCounted === '1') return
    el.dataset.rsCounted = '1'
    const target = Number(el.getAttribute('data-rs-count'))
    if (!Number.isFinite(target) || target <= 0) return
    const started = performance.now()
    const tick = now => {
      const progress = Math.min(1, (now - started) / durationMs)
      const eased = 1 - Math.pow(1 - progress, 3)
      el.textContent = String(Math.round(target * eased))
      if (progress < 1) requestAnimationFrame(tick)
    }
    el.textContent = '0'
    requestAnimationFrame(tick)
  }
  const nodes = [...root.querySelectorAll('[data-rs-count]')].filter(el => el.dataset.rsCounted !== '1')
  if (!nodes.length) return () => {}
  const io = new IntersectionObserver(entries => entries.forEach(entry => { if (entry.isIntersecting) { run(entry.target); io.unobserve(entry.target) } }), { threshold: 0.4 })
  nodes.forEach(el => io.observe(el))
  return () => io.disconnect()
}
