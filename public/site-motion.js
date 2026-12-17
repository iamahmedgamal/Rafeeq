// Brings the generated pages to life as the reader scrolls, without touching the text or the layout: blocks below
// the fold fade up in the order they sit in, and cards lift a couple of pixels under the pointer (the lift is CSS).
// Only blocks that are still below the fold at load are hidden first, so nothing the reader is already looking at
// moves, and a device that asked for less motion, or a browser without IntersectionObserver, gets the page untouched.
(() => {
  const root = document.documentElement
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduced || typeof IntersectionObserver === 'undefined') return
  const main = document.querySelector('main')
  if (!main) return
  root.classList.add('motion')
  const below = el => el.getBoundingClientRect().top > window.innerHeight * 0.88
  const blocks = [...main.children].filter(el => below(el) && !el.matches('script, style'))
  const groups = new Map()
  blocks.forEach(el => {
    const parent = el.parentElement || main
    const index = groups.get(parent) || 0
    groups.set(parent, index + 1)
    el.style.setProperty('--i', String(Math.min(index, 8)))
    el.classList.add('reveal')
  })
  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return
      entry.target.classList.add('is-in')
      io.unobserve(entry.target)
    })
  }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' })
  blocks.forEach(el => io.observe(el))
})()

// Copy buttons on the static pages: a 64-character fingerprint cannot be selected by hand on a phone, so the
// button copies the value it carries and says so for a moment. Nothing else on the page depends on this, and a
// browser without the clipboard API leaves the text selectable exactly as before.
document.addEventListener('click', event => {
  const button = event.target.closest && event.target.closest('[data-copy]')
  if (!button) return
  const was = button.textContent
  const done = () => { button.textContent = document.documentElement.lang === 'en' ? 'Copied' : 'اتنسخ'; button.setAttribute('aria-live','polite'); setTimeout(() => { button.textContent = was }, 1600) }
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(button.dataset.copy).then(done).catch(() => {})
})
