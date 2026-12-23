// A count on the radar screen is only a count when the list behind it was read. Before the read answers, and after
// it fails with nothing standing, the screen says which state it is instead of printing zero. Rows that survived a
// failed refresh still count: they are on the screen, and the error line above them says they are for review only.
export const pageReadState = page => {
  if (!page || !page.state || page.state === 'loading') return 'loading'
  if (page.state === 'ready' || typeof page.count === 'number') return 'counted'
  return 'unread'
}

// The funnel counts every loaded record across the queue and the changes list, so it is only whole when both were
// read. One failed list makes the numbers partial, not zero.
export const funnelReadState = ({ readState, readErrors = [], listCount = 3 } = {}) =>
  readState !== 'ready' ? 'loading' : !readErrors.length ? 'ready' : readErrors.length >= listCount ? 'unread' : 'partial'

// A read where every list failed is not a read. loadAll used to call the screen ready whatever came back, so a
// dashboard whose three lists all errored printed a funnel of zeros over nothing (main, 23 Dec).
export const allPagesUnread = results =>
  Array.isArray(results) && results.length > 0 && results.every(ok => ok === false)
