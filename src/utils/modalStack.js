// A single stack owns Back/Escape. Capture prevents the app shell from navigating
// home when a child dialog is dismissed. Kept independent of React for testing.
const stack = []
let installed = false
let pendingBack = 0
let sequence = 0

export function hasActiveModal() { return stack.length > 0 }

// The shell listener may have been attached before this stack's listener.
export function hasPendingModalBack() { return pendingBack > 0 }

export function dismissActiveModal() {
  const entry = stack.at(-1)
  if (!entry) return false
  entry.close()
  return true
}

export function registerModal(close) {
  if (!installed) {
    window.addEventListener('popstate', event => {
      if (pendingBack) {
        pendingBack--
        event.stopImmediatePropagation()
        return
      }
      const entry = stack.at(-1)
      if (!entry) return
      event.stopImmediatePropagation()
      entry.popped = true
      entry.close()
    }, true)
    window.addEventListener('keydown', event => {
      if (event.key === 'Escape' && stack.length) {
        event.preventDefault()
        event.stopImmediatePropagation()
        dismissActiveModal()
      }
    }, true)
    installed = true
  }
  const entry = { id: `rfq-dialog-${++sequence}`, close, popped: false }
  stack.push(entry)
  try { window.history.pushState({ ...window.history.state, rfqDialog: entry.id }, '') } catch {}
  return () => {
    const index = stack.indexOf(entry)
    if (index >= 0) stack.splice(index, 1)
    if (!entry.popped && window.history.state?.rfqDialog === entry.id) {
      pendingBack++
      window.history.back()
    }
  }
}
