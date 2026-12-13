// Whether a stored version number can be judged by the release list at all.
//
// The dashboard says «v2.0.1 مش إصدار منشور على GitHub» when a version the app recorded is not among the
// tags GitHub returned. That is only a fact if the list actually covers that version. On 13 December the
// releases endpoint returned 48 releases whose oldest tag was v2.4.0, so every user on an older build
// would have been told their release never existed - a claim about the world made from a list that cannot
// see that far back.
//
// The rule here: a version older than the oldest tag the list contains is unknown, not unpublished.
export function compareVersionLabels(a, b) {
  const pa = String(a ?? '').trim().split('.').map(n => Number(n) || 0)
  const pb = String(b ?? '').trim().split('.').map(n => Number(n) || 0)
  const len = Math.max(pa.length, pb.length)
  for (let i = 0; i < len; i++) {
    const x = pa[i] || 0
    const y = pb[i] || 0
    if (x !== y) return x > y ? 1 : -1
  }
  return 0
}

export const oldestLabel = labels => (Array.isArray(labels) ? labels.filter(v => /^\d+(\.\d+)*$/.test(String(v ?? '').trim())).reduce((oldest, v) => (oldest == null || compareVersionLabels(v, oldest) < 0 ? v : oldest), null) : null)

// True when the release list cannot speak about this version: it is older than everything the list holds.
export function beyondReleaseList(version, publishedTags) {
  const oldest = oldestLabel(publishedTags)
  if (!oldest || !/^\d+(\.\d+)*$/.test(String(version ?? '').trim())) return false
  return compareVersionLabels(version, oldest) < 0
}
