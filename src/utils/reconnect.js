// The prayers screen tells the user the times will load by themselves once there is a connection,
// so something has to make that true: when the device comes back online, the screen refetches
// instead of waiting for a tap. Kept separate from the component so it can be tested without
// rendering, and so the same hook serves the home widget.
export function onReconnect(handler, target = typeof window !== 'undefined' ? window : null) {
  if (!target || typeof handler !== 'function') return () => {}
  const listener = () => handler()
  target.addEventListener('online', listener)
  return () => target.removeEventListener('online', listener)
}
