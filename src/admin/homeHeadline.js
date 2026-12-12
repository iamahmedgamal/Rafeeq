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
// The three numbers sit on the same screen as the period filter, so a reader assumes the filter moves them. It does
// not: downloads are GitHub's counter since launch, and the two install counts are snapshots of the builds people are
// on right now. The row says so above itself instead of leaving the assumption standing.
export const HEADLINE_SCOPE = 'الأرقام دي إجمالي من الإطلاق، ومش بتتأثر بفلتر مدة الرسم.'

export const DOWNLOADS_FOOT = 'إصدارات GitHub المنشورة بعد الإطلاق فقط. التنزيلات اللي حصلت بعد الإطلاق لإصدار أقدم مش محسوبة، والعداد بيشمل تنزيلاتك'

// `versionCompare` is the same object the version card uses (uc.nativeVersions against the published version), so the
// headline and the card are two readings of one field set and cannot disagree. `published` is the newest release that
// is not a draft and not a pre-release, read from GitHub; `newestBuild` is the newest build of any kind, so a test
// build is never read as the published one.
export function headlineNumbers({ downloads, versionCompare, published, newestBuild, latestSampled } = {}) {
  const downloaded = num(downloads?.value)
  const installs = num(versionCompare?.installs)
  const counted = num(versionCompare?.latestCount)
  // A version the count sample never listed was never counted. The sampled names come from the last PAGE_SIZE users,
  // so a published build nobody among them is on is simply absent from the list: absent is not the same as a measured
  // zero, and printing one would be a number this screen does not have. A caller that says the sample was complete
  // may still read absence as a zero; an unread count stays null either way.
  const sampled = latestSampled ?? versionCompare?.latestSampled
  const missingFromSample = counted == null && sampled === false && installs != null
  const latest = counted != null ? counted : installs == null || missingFromSample ? null : 0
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
    latestFoot: missingFromSample
      ? `آخر إصدار منشور${publishedName} مش في عينة الإصدارات المقروءة، فمفيش عدد ليه هنا. من ${fmtHeadline(installs)} سجل مثبّت عليه التطبيق${newestLine}`
      : counted != null
      ? `من ${fmtHeadline(installs)} سجل مثبّت عليه التطبيق${share == null ? '' : ` · ${share}%`}`
      : installs == null
        ? 'العدّ لسه ما اتقراش'
        : `مفيش سجل مثبّت على آخر إصدار منشور${publishedName} — من ${fmtHeadline(installs)} سجل مثبّت عليه التطبيق${newestLine}`,
    previous: previous ? previous.n : null,
    previousFoot: previous ? (previous.v ? `v${previous.v}` : 'إصدار أقدم من غير رقم مسجل') : 'مفيش إصدار أقدم مسجل'
  }
}
