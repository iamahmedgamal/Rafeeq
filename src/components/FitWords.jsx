import { useLayoutEffect, useRef, useState } from 'react'

// 9 Dec: a one-line row truncates, but never in the middle of a word. CSS text-overflow lands wherever the box ends,
// so the trip label was cut inside its last word. This cuts the label to the longest run of whole words that fits and
// puts the ellipsis on the gap between words. It measures with the element's own computed font, re-measures when the
// text changes, when the viewport resizes and once the webfont is ready, and never shrinks the box it measures: the
// row gives it a fixed width (flex-1), so the measurement cannot chase itself.
let canvasCtx = null
const ctxFor = font => {
  if (!canvasCtx) canvasCtx = document.createElement('canvas').getContext('2d')
  canvasCtx.font = font
  return canvasCtx
}
export const fitWords = (text, maxWidth, font) => {
  const ctx = ctxFor(font)
  if (ctx.measureText(text).width <= maxWidth) return text
  const ell = '…'
  const ellWidth = ctx.measureText(ell).width
  const words = text.split(' ')
  for (let i = words.length - 1; i > 0; i--) {
    const candidate = words.slice(0, i).join(' ')
    if (ctx.measureText(candidate).width + ellWidth <= maxWidth) return candidate + ell
  }
  return ell
}
export default function FitWords({ text, className = '', style }) {
  const ref = useRef(null)
  const [shown, setShown] = useState(text)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return undefined
    let raf = 0
    const fit = () => {
      const width = el.clientWidth
      if (!width) return
      const cs = getComputedStyle(el)
      const font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
      setShown(fitWords(text, width, font))
    }
    fit()
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit).catch(() => {})
    const onResize = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(fit) }
    window.addEventListener('resize', onResize)
    return () => { window.removeEventListener('resize', onResize); cancelAnimationFrame(raf) }
  }, [text])
  return <span ref={ref} className={className} style={style}>{shown}</span>
}
