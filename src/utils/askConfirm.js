// One in-app confirmation dialog for the whole app.
//
// window.confirm shows the browser's own box, which on Android reads «localhost says» and looks like a
// fault rather than a question, cannot be styled or translated, and is not part of the app's back
// handling. This module lets any screen ask for a confirmation and wait for the answer, and
// ConfirmHost renders it with the app's own dialog.

let waiter = null
let current = null
const listeners = new Set()

export function askConfirm({ title = 'تأكيد الإجراء', message = '', confirmText = 'تأكيد', cancelText = 'إلغاء', danger = false } = {}) {
  return new Promise(resolve => {
    // A second question while one is open answers the first with no, so nothing is ever left waiting.
    if (waiter) { const previous = waiter; waiter = null; try { previous(false) } catch {} }
    waiter = resolve
    current = { title, message, confirmText, cancelText, danger }
    listeners.forEach(fn => { try { fn(current) } catch {} })
  })
}

export function subscribeConfirm(fn) {
  listeners.add(fn)
  try { fn(current) } catch {}
  return () => { listeners.delete(fn) }
}

export function currentConfirm() { return current }

export function resolveConfirm(value) {
  const done = waiter
  waiter = null
  current = null
  listeners.forEach(fn => { try { fn(null) } catch {} })
  if (done) { try { done(!!value) } catch {} }
}
