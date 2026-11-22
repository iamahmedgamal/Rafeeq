import { useEffect, useRef } from 'react'
import { registerModal } from './modalStack.js'
import { acquirePageScrollLock } from './pageScrollLock.js'

const focusable = 'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

export function useModal(open, onClose) {
  const panelRef = useRef(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {
    if (!open) return
    const previousFocus = document.activeElement
    const releaseScroll = acquirePageScrollLock()
    const unregister = registerModal(() => closeRef.current?.())
    const panel = panelRef.current
    const frame = requestAnimationFrame(() => {
      const target = panel?.querySelector('[data-modal-initial-focus], [autofocus]') || panel?.querySelector(focusable) || panel
      target?.focus({ preventScroll: true })
    })
    const trap = event => {
      if (event.key !== 'Tab' || !panel || !panel.contains(document.activeElement)) return
      const items = [...panel.querySelectorAll(focusable)].filter(el => el.getClientRects().length)
      const first = items[0], last = items.at(-1)
      if (!first) { event.preventDefault(); panel.focus(); return }
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
    }
    panel?.addEventListener('keydown', trap)
    return () => {
      cancelAnimationFrame(frame)
      panel?.removeEventListener('keydown', trap)
      unregister()
      releaseScroll()
      if (previousFocus?.isConnected) previousFocus.focus?.({ preventScroll: true })
    }
  }, [!!open])
  return panelRef
}
