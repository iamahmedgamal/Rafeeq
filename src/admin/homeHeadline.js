// The three numbers the owner asked to see first on the home screen: downloads since launch, how many installs sit on
// the latest published build, and how many sit on the build before it. Pure on purpose - the screen owns the reads,
// this file owns what a read means, so the arithmetic can be tested without Firebase or React.
//
// Nothing here invents a number. A count that was not read is null, and the tile that renders it says so instead of
// printing a zero.

const nf = new Intl.NumberFormat('en-US')
const num = v => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null)
export const fmtHeadline = v => (v == null ? 'لسه' : nf.format(Math.round(v)))

// Downloads are GitHub's own counter on the published APK file, counted from the launch-night build onward. GitHub
// keeps one counter per release file and cannot split it by date, so the foot states the window it really covers.
export const DOWNLOADS_FOOT = 'إصدارات GitHub المنشورة بعد الإطلاق فقط. التنزيلات اللي حصلت بعد الإطلاق لإصدار أقدم مش محسوبة، والعداد بيشمل تنزيلاتك'

// `versionCompare` is the same object the version card uses (uc.nativeVersions against the published version), so the
// headline and the card are two readings of one field set and cannot disagree. `published` is the newest release that
// is not a draft and not a pre-release, read from GitHub; `newestBuild` is the newest build of any kind, so a test
// build is never read as the published one.
export function headlineNumbers({ downloads, versionCompare, published, newestBuild } = {}) {
  const downloaded = num(downloads?.value)
  const installs = num(versionCompare?.installs)
  const counted = num(versionCompare?.latestCount)
  // A published version the count sample does not list is zero installs on it, not a read that has not landed: the
  // version came from GitHub and the count came from the server, so the zero is measured. An unread count stays null.
  const latest = counted != null ? counted : installs == null || !(published?.version || versionCompare?.latestV) ? null : 0
  const prevCount = num(versionCompare?.previous?.n)
  const previous = prevCount == null ? null : { v: String(versionCompare.previous.v || ''), n: prevCount }
  // Share of installs sitting on the published build. Only when both sides were read: a share over an unread
  // denominator is a number nobody measured, and a share of a zero is not a reading either.
  const share = counted != null && installs ? Math.round((counted / installs) * 100) : null
  const publishedName = published?.version ? ` (v${published.version})` : ''
  const newestLine = newestBuild?.tag ? ` · أحدث بناء على GitHub ${newestBuild.tag}${newestBuild.prerelease ? ' (تجريبي)' : ''}` : ''
  return {
    downloads: downloaded,
    downloadsFoot: DOWNLOADS_FOOT,
    latest,
    // «لسه» means the read has not landed. A published build that came back with no records is a different fact, and
    // the tile says zero while this line names the version, the installs the count covers, and the newest build.
    latestFoot: counted != null
      ? `من ${fmtHeadline(installs)} سجل مثبّت عليه التطبيق${share == null ? '' : ` · ${share}%`}`
      : installs == null
        ? 'عدّ التثبيتات ما اتقراش من الخادم، فمفيش رقم هنا'
        : !(published?.version || versionCompare?.latestV)
          ? 'آخر إصدار منشور ما اتقراش من GitHub، فمش عارفين نقارن التثبيتات بيه'
          : `مفيش سجل مثبّت على آخر إصدار منشور${publishedName} — من ${fmtHeadline(installs)} سجل مثبّت عليه التطبيق${newestLine}`,
    previous: previous ? previous.n : null,
    // «مفيش إصدار أقدم مسجل» is a claim about the world, and it is only true when the count landed and listed no
    // older build. Said over a read that never happened, it told the reader there is no older release when nobody
    // had looked - the same mistake as printing a zero for an unread count.
    previousFoot: previous
      ? (previous.v ? `v${previous.v}` : 'إصدار أقدم من غير رقم مسجل')
      : installs == null
        ? 'العدّ لسه ما اتقراش'
        : 'مفيش إصدار أقدم مسجل'
  }
}
