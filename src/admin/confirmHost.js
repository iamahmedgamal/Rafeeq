// The promise behind the dashboard's confirmation dialog, kept apart from the React host so it can be tested without
// a browser: a call resolves true only when the person pressed the confirm button, and false on cancel, Escape or a
// click outside - the same three ways window.confirm answers no.
let host = null

export function registerConfirmHost(fn) {
  host = fn
  return () => { if (host === fn) host = null }
}

export function confirmAction(options) {
  const opts = typeof options === 'string' ? { message: options } : (options || {})
  if (host) return host(opts)
  // No host mounted (a screen rendered outside the admin shell): ask the browser rather than skip the confirmation.
  return Promise.resolve(typeof window !== 'undefined' && typeof window.confirm === 'function' && window.confirm(opts.message || '') === true)
}
