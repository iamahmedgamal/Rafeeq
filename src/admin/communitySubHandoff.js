// The overview queue card counts open community reports, so its click has to land on the reports list, not on
// the community screen's default posts list: a counted number whose door opens somewhere else reads as a wrong
// count. The card hands the sub-tab over here and the community screen takes it once when it mounts.
let pending = ''

export function setPendingCommunitySub(sub) {
  pending = String(sub || '')
}

export function takePendingCommunitySub() {
  const sub = pending
  pending = ''
  return sub
}
