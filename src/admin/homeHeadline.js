// The three numbers the owner asked to see first on the home screen: downloads since launch, how many installs sit on
// the latest published build, and how many sit on the build before it. Pure on purpose - the screen owns the reads,
// this file owns what a read means, so the arithmetic can be tested without Firebase or React.
//
// Nothing here invents a number. A count that was not read is null, and the tile that renders it says so instead of
// printing a zero.

const nf = new Intl.NumberFormat('en-US')
const num = v => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null)
export const fmtHeadline = v => (v == null ? '—' : nf.format(Math.round(v)))

// Downloads are GitHub's own counter on the published APK file, counted from the launch-night build onward. GitHub
// keeps one counter per release file and cannot split it by date, so the foot states the window it really covers.
export const DOWNLOADS_FOOT = 'إصدارات GitHub المنشورة بعد الإطلاق فقط. التنزيلات اللي حصلت بعد الإطلاق لإصدار أقدم مش محسوبة، والعداد بيشمل تنزيلاتك'

// `versionCompare` is the same object the version card uses (uc.nativeVersions against the published version), so the
// headline and the card are two readings of one field set and cannot disagree.
export function headlineNumbers({ downloads, versionCompare } = {}) {
  const downloaded = num(downloads?.value)
  const installs = num(versionCompare?.installs)
  const latest = num(versionCompare?.latestCount)
  const prevCount = num(versionCompare?.previous?.n)
  const previous = prevCount == null ? null : { v: String(versionCompare.previous.v || ''), n: prevCount }
  // Share of installs sitting on the published build. Only when both sides were read: a share over an unread
  // denominator is a number nobody measured.
  const share = latest != null && installs ? Math.round((latest / installs) * 100) : null
  return {
    downloads: downloaded,
    downloadsFoot: DOWNLOADS_FOOT,
    latest,
    // An unread install count is not "nobody is on the latest build": it is a count that has not landed yet.
    latestFoot: latest == null
      ? (installs == null ? 'العدّ لسه ما اتقراش' : `من ${fmtHeadline(installs)} سجل مثبّت عليه التطبيق · آخر إصدار مش مسجل في العدّ`)
      : `من ${fmtHeadline(installs)} سجل مثبّت عليه التطبيق${share == null ? '' : ` · ${share}%`}`,
    previous: previous ? previous.n : null,
    previousFoot: previous ? (previous.v ? `v${previous.v}` : 'إصدار أقدم من غير رقم مسجل') : 'مفيش إصدار أقدم مسجل'
  }
}
