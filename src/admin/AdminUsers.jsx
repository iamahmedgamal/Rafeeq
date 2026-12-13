import {sourceHasData, sourceMessage} from './sourceStatus'
import { loadedShareFoot, totalFoot } from './userStatsFoot.js'
import {arDateTime} from '../utils/dateFormat.js'
import {computeSubscriptionStatus} from '../utils/proLogic.js'
import UserDirectory from './UserDirectory.jsx'
import { USER_EXPORT_HEADERS, publicUserRow } from './reportExport'
import { catalogSearchKey } from '../utils/catalogBrowse'
import { useMemo, useEffect, useRef, useState } from 'react'
import { Download, Search } from 'lucide-react'
import { Badge, Button, Card, DataTable, Empty, PageHeader, Segmented, Stat, fmtNum, inputCls } from './ui'
import { useMetricClock } from './useMetricClock'
import { useAdminSummary } from './useAdminSummary.js'
import { isStale } from './summaryModel.js'
import { PLATFORM_LABELS, PROVIDER_LABELS, activeUsers, providerOf, toDate, userActivitySegment } from './analytics'
import { accountLabel, shownOr } from './userRowLabel'
import { PAGE_SEARCH_NOTE, PAGE_SIZE, countContradiction, pageFootText } from './pagedSources'
import { usersEmptyCopy } from './usersEmptyState.js'
import FootLine from './FootLine'

const rel = v => {
  const d = toDate(v); if (!d) return '—'
  if (d.getTime() > Date.now()) return 'تاريخ مستقبلي'
  const mins = Math.floor((Date.now() - d.getTime()) / 6e4)
  if (mins < 1) return 'من أقل من دقيقة'
  // Arabic spells out one and two, so the numeral is dropped there and kept from three up: «من ساعتين», «من 3 ساعات».
  // The unit word already carries the dual, so «من 2 ساعتين» reads as machine Arabic.
  if (mins < 60) return mins === 1 ? 'من دقيقة' : mins === 2 ? 'من دقيقتين' : `من ${mins} ${mins <= 10 ? 'دقايق' : 'دقيقة'}`
  const h = Math.floor(mins / 60)
  if (h < 24) return h === 1 ? 'من ساعة' : h === 2 ? 'من ساعتين' : `من ${h} ${h <= 10 ? 'ساعات' : 'ساعة'}`
  const dd = Math.round(h / 24)
  return dd < 60 ? (dd === 1 ? 'من يوم' : dd === 2 ? 'من يومين' : `من ${dd} ${dd <= 10 ? 'أيام' : 'يوم'}`) : arDateTime(d, { time: false })
}

// The read pages the whole collection by document id, so the table would otherwise open in id order. The admin wants
// the most recently active accounts first: sort on the client by lastSeen, newest first, and keep the records that
// have no lastSeen at the end. Sorting here never drops a record the way an orderBy on that field would.
const lastSeenMs = row => {
  const value = row?.lastSeen
  if (value == null) return null
  if (typeof value === 'number') return value
  if (typeof value.toMillis === 'function') return value.toMillis()
  if (typeof value.seconds === 'number') return value.seconds * 1000
  const parsed = Date.parse(value)
  return Number.isFinite(parsed) ? parsed : null
}
const byLastSeen = (a, b) => {
  const left = lastSeenMs(a), right = lastSeenMs(b)
  if (left == null && right == null) return 0
  if (left == null) return 1
  if (right == null) return -1
  return right - left
}

export default function AdminUsers({ d, loading, reload, openUser360, exportCsv, isOwner = false, pageInfo, onLoadMore, paging }) {
  const metricNow = useMetricClock()
  const [q, setQ] = useState('')
  // Opens on Google. Ahmed asked for it: «عايز الديفولت هو جوجل يظهرلي بدال كله». A provider filter that starts
  // applied makes a handful of Google accounts read as the whole population, so the count line under the toolbar
  // prints how many Google rows sit inside how many loaded rows, plus the total the server reported, on every
  // render and whatever the filter is. The number carries the limit; no comment claims a default the screen no
  // longer has.
  const [prov, setProv] = useState('google.com')
  // A provider filter that counts the first page only would print «6 من 50» and read as 12% of the population. While a
  // provider is selected the screen pages the rest in by itself, up to a guard, so the number under the toolbar is a
  // count over every loaded record; until it finishes, the line says pages are still missing.
  const autoLoadRef = useRef(0)
  const { summary, state: summaryState, reload: reloadSummary } = useAdminSummary()
  const [seg, setSeg] = useState('all')
  const profiles = useMemo(() => new Map((d.cProfs || []).map(p => [p.uid, p])), [d.cProfs])
  // Pro comes from the subscription record. The profile's isPro flag is written on grant and never cleared on
  // expiry, so counting it would show lapsed accounts as Pro.
  const subs = useMemo(() => new Map((d.subs || []).map(s => [s.uid, s])), [d.subs])
  // A person's records are looked up by id for the people on screen. Until that lookup answered for a row, the row
  // says unread; «no record» is printed only when the server answered and there is none.
  const recordsRead = useMemo(() => new Set(d.recordUids || []), [d.recordUids])
  const rows = useMemo(() => (d.users || []).map(u => {
    const cp = profiles.get(u.uid) || {}
    return { ...u, id: u.uid, displayName: cp.displayName || u.name || '', username: cp.username || '', sub: subs.get(u.uid) || null, recordsRead: recordsRead.has(u.uid), pro: computeSubscriptionStatus(subs.get(u.uid)), points: Number(cp.points || 0), referrals: Number(cp.referralsCount || 0), provider: providerOf(u), firstAt: toDate(u.firstSeen)?.getTime() || 0, lastAt: toDate(u.lastSeen || u.firstSeen)?.getTime() || 0 }
  }).sort(byLastSeen), [d.users, profiles, subs, recordsRead])

  const usersPage = (pageInfo && pageInfo('users')) || {}
  useEffect(() => {
    if (prov === 'all') { autoLoadRef.current = 0; return }
    if (!onLoadMore || paging || usersPage.done || !usersPage.cursor) return
    if (autoLoadRef.current >= 40) return
    autoLoadRef.current += 1
    onLoadMore('users')
  }, [prov, onLoadMore, paging, usersPage.done, usersPage.cursor])
  const loadedUsers = (d.users || []).length
  const needle = catalogSearchKey(q)
  const filtered = rows.filter(r => {
    if (prov !== 'all' && r.provider !== prov) return false
    if (['active','dormant'].includes(seg) && userActivitySegment(r, metricNow) !== seg) return false
    if (seg === 'pro' && !r.pro.isPro) return false
    if (!needle) return true
    return [r.displayName, r.username, r.email, r.uid, r.device].some(x => catalogSearchKey(x).includes(needle))
  })
  const unreadRecords = rows.filter(r => !r.recordsRead).length
  // Pro is read from the subscription record, so the filter needs every row on the page read. One unread row means
  // the list it would filter is missing people, so the filter waits instead of printing a list that leaves them out.
  const proFilterUnavailable = seg === 'pro' && unreadRecords > 0
  const act = activeUsers(d.users || [], metricNow)
  const google = rows.filter(r => r.provider === 'google.com').length
  const provRows = rows.filter(r => r.provider === prov).length
  // The loaded page is a slice: «8 من 1,238» would say eight people sign in with Google when the server summary says 37.
  // The line shows the slice and the server's own count side by side, and «شوف الكل» drops the filter.
  const providerServerCount = prov === 'google.com' ? (Number.isFinite(summary?.usersGoogle) ? summary.usersGoogle : null)
    : prov === 'anonymous' ? (Number.isFinite(summary?.usersAnonymous) ? summary.usersAnonymous : null)
      : prov === 'password' ? (Number.isFinite(summary?.usersPassword) ? summary.usersPassword : null) : null
  // A filter that matched nothing is not an empty database. Say which page the filter ran on and what to try.
  const emptyCopy = usersEmptyCopy({ prov, seg, search: q, loaded: loadedUsers, total: d.st?.usersTotal })

  const columns = [
    { key: 'displayName', label: 'الحساب', render: r => { const label = accountLabel(r); return (
      <div className="min-w-0">
        <button type="button" className="block max-w-full truncate text-start font-semibold text-brand hover:underline dark:text-mint" onClick={event=>{event.stopPropagation();openUser360(r.uid)}}>{label.name}{r.username && <span className="mx-1.5 text-xs font-normal text-brand" dir="ltr">@{r.username}</span>}</button>
        {label.sub && <p className="truncate text-sm text-slate-500 dark:text-slate-400" dir="auto" style={{ textAlign: 'start' }}>{label.sub}</p>}
      </div>) } },
    { key: 'provider', label: 'طريقة محفوظة', render: r => <Badge tone={PROVIDER_LABELS[providerOf(r)] && providerOf(r) !== 'anonymous' ? 'brand' : 'neutral'}>{PROVIDER_LABELS[providerOf(r)] || `قيمة غير معروفة: ${providerOf(r)}`}</Badge> },
    { key: 'platform', label: 'نظام جهاز آخر دخول', render: r => <span className="text-sm">{shownOr(PLATFORM_LABELS[r.platform] || r.platform)}{shownOr(r.appVersion, '') ? ` · v${shownOr(r.appVersion, '')}` : ''}</span> },
    { key: 'isPro', label: 'الباقة', sort: r => (r.pro.isPro ? 1 : 0), render: r => (r.pro.isPro ? <Badge tone="pro">Pro</Badge> : <span className="text-sm text-slate-600 dark:text-slate-400">{r.recordsRead ? (r.sub ? (r.pro.tier === 'expired' ? `منتهي${r.pro.expiresAt ? ' ' + arDateTime(r.pro.expiresAt, { time: false, timeZone: 'Africa/Cairo' }) : ''}` : 'مجاني') : 'مفيش سجل اشتراك') : <span title="سجل الاشتراك لسه ما اتقراش">لسه ما اتقراش</span>}</span>) },
    { key: 'points', label: 'النقاط', align: 'end', render: r => <span className="rf-num">{fmtNum(profiles.has(r.uid)?r.points:null)}</span> },
    { key: 'firstAt', label: 'أول دخول', render: r => <span className="text-sm text-slate-500">{rel(r.firstSeen)}</span> },
    { key: 'lastAt', label: 'آخر ظهور', render: r => <span className="text-sm">{rel(r.lastSeen || r.firstSeen)}</span> },
    { key: 'open', label: '', sortable: false, render: () => <span className="whitespace-nowrap text-xs font-bold text-brand dark:text-mint">افتح الملف ›</span> }
  ]

  if (!d.usersLoaded) return <div>
    <PageHeader title="المستخدمون" actions={<Button onClick={reload} disabled={loading}>تحديث البيانات</Button>} />
    {isOwner&&<details className="mt-4 rounded-xl border border-line p-3 dark:border-night-line"><summary className="inline-flex min-h-11 cursor-pointer items-center font-bold sm:min-h-0">أدوات متقدمة</summary><UserDirectory onOpen={openUser360}/></details>}<Card>{loading?<p role="status" className="text-sm">جاري تحميل المستخدمين…</p>:<p role="alert" className="text-sm text-rose-700 dark:text-rose-300">{sourceMessage(d.sources?.users)||'سجلات المستخدمين ما اتحمّلتش. اتأكد من الاتصال وحاول تاني.'}</p>}</Card>
  </div>

  return (
    <div>
      <PageHeader title="المستخدمون" subtitle="كل سجلات الحساب: المسجّلين والزوار بدون حساب. اضغط على أي صف لعرض ملفه."
        actions={<><Button onClick={reload} disabled={loading}>تحديث البيانات</Button><details className="relative"><summary className="inline-flex min-h-11 cursor-pointer select-none items-center px-1 text-xs font-bold text-brand underline-offset-4 hover:underline dark:text-mint sm:min-h-0">المزيد</summary><div className="absolute end-0 z-20 min-w-48 rounded-xl border border-line bg-white p-2 shadow-lg dark:border-night-line dark:bg-night-2"><Button disabled={proFilterUnavailable} onClick={() => exportCsv(`rafeeq-users-${new Date().toISOString().slice(0,10)}.csv`, USER_EXPORT_HEADERS, filtered.map(publicUserRow))}><Download size={14} />تصدير الملخص (CSV)</Button></div></details></>} />
      {/* Only the two numbers counted on the whole set get a card. Google and 30-day activity are read off the loaded
          page, so they sit together on one sample line that says so, instead of wearing a card that reads as a total. */}
      <div className="mt-4 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
        <Stat label="سجلات محمّلة" value={fmtNum(rows.length)} foot={totalFoot(sourceHasData(d.sources?.usersTotal), d.st?.usersTotal, fmtNum)} />
        <Stat label="اشتراكات Pro فعّالة" value={fmtNum(Number.isFinite(d.st?.subsCount) ? d.st.subsCount : null)} foot={Number.isFinite(d.st?.subsCount) ? 'عدّاد من السيرفر: الحسابات المسجّلة pro وحالتها active، من غير مراجعة تاريخ الانتهاء. عمود «الباقة» في الجدول بيقرا سجل الاشتراك جوّا كل مستخدم، فمستخدم السيرفر عادّه pro ممكن يبان فيه «مفيش سجل اشتراك».' : (d.sources?.subsCount==='not_requested'||!d.sources?.subsCount)
          ? 'لسه ما اتقرأتش: العدّ بيتقرا لما تطلبه. اضغط «تحديث البيانات» فوق، أو «اقرأ العدادات» في الرئيسية.'
          : sourceMessage(d.sources?.subsCount)} />
      </div>
      <p className="mt-3 rounded-xl border border-dashed border-slate-300 px-3 py-2 text-xs leading-6 text-slate-600 dark:border-slate-600 dark:text-slate-300" role="status">أرقام الصفحة المحمّلة ({fmtNum(rows.length)} سجل): حسابات Google {fmtNum(google)} ({loadedShareFoot(rows.length, google, fmtNum)}) · نشطين النهاردة {fmtNum(act.dau)}. دي محسوبة على السجلات المحمّلة دلوقتي (اللي فوق بيقول كام محمّل من كام إجمالي).</p>
      <Card className="mt-4" pad={false}>
        {summary && <p className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2 text-xs text-slate-600 dark:border-night-line dark:text-slate-300" role="status">
          <span>{summary.live ? 'الملخص العام: قراءة حالية من الخادم' : 'الملخص العام: أرقام محفوظة من قراءة سابقة'} · آخر تحديث {arDateTime(summary.asOf) || 'مفيش وقت مسجل'}{!summary.live && isStale(summary) ? ' · قديم' : ''}</span>
          {!summary.live && <Button variant="ghost" onClick={reloadSummary} disabled={summaryState === 'loading'}>{summaryState === 'loading' ? 'بيتحمّل…' : 'حدّث الملخص'}</Button>}
        </p>}
        {!summary && summaryState === 'offline' && <p className="border-b border-line px-3 py-2 text-xs text-amber-700 dark:border-night-line dark:text-amber-300" role="status">حالة تحديث الملخص العام غير متاحة حالياً؛ الأرقام أسفل من المصادر المحددة بجانب كل رقم.</p>}
        <p className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2 text-xs text-slate-600 dark:border-night-line dark:text-slate-300" role="status">
          <FootLine at={usersPage.at} label="المستخدمون" foot={{ loaded: loadedUsers, total: d.st?.usersTotal, hasMore: !usersPage.done, done: usersPage.done }} />
          <Button variant="ghost" onClick={reload} disabled={loading}>{loading ? 'بيتحمّل…' : 'تحديث'}</Button>
        </p>
        <div className="flex flex-col gap-2 border-b border-line p-3 dark:border-night-line sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative w-full min-w-0 sm:flex-1 sm:basis-56">
            <Search size={15} className="pointer-events-none absolute top-1/2 -translate-y-1/2 text-slate-400 [inset-inline-start:12px]" />
            <input type="search" dir="auto" aria-label="بحث في السجلات المحمّلة" value={q} onChange={e => setQ(e.target.value)} placeholder="بحث في المحمّل: بالاسم أو البريد أو المعرّف" className={inputCls + ' ps-9'} />
          </div>
          <select value={prov} onChange={e => setProv(e.target.value)} className={inputCls.replace('w-full', 'w-full sm:w-auto sm:min-w-[170px]')} aria-label="طريقة التسجيل">
            <option value="all">كل طرق التسجيل</option><option value="google.com">حسابات Google بس</option>
            {Object.entries(PROVIDER_LABELS).filter(([k]) => k !== 'google.com').map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          <div className="-mx-1 max-w-full overflow-x-auto px-1 pb-0.5 sm:mx-0 sm:overflow-visible sm:px-0"><Segmented value={seg} onChange={setSeg} options={[['all', 'الكل'], ['active', 'نشط'], ['dormant', 'خامل'], ['pro', 'Pro']]} /></div>
        </div>
{prov !== 'all' && <p data-testid="users-count-line" className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-1.5 text-xs font-semibold text-slate-600 dark:border-night-line dark:text-slate-300"><span>{`${PROVIDER_LABELS[prov] || prov}: ${fmtNum(provRows)} من ${fmtNum(rows.length)} محمّل${rows.length ? ` · ${fmtNum(Math.round((provRows / rows.length) * 100))}%` : ''}${providerServerCount != null ? ` · على الخادم ${fmtNum(providerServerCount)}` : ''} · ${Number.isFinite(d.st?.usersTotal) ? `من ${fmtNum(d.st.usersTotal)} إجمالي` : 'الإجمالي مش متاح دلوقتي'}${usersPage.done ? '' : ' · لسه فيه صفحات مش محمّلة'}`}</span><Button variant="ghost" onClick={() => setProv('all')}>شوف الكل</Button></p>}
        {d.recordsError&&<p role="alert" className="border-b border-line px-3 py-2 text-xs leading-6 text-amber-700 dark:border-night-line dark:text-amber-300">{sourceMessage(d.recordsError)}</p>}
        {proFilterUnavailable ? <p role="alert" className="p-4 text-sm text-rose-700 dark:text-rose-300">ملفات المجتمع ما اتحمّلتش؛ فلتر Pro مش متاح دلوقتي. حدّث البيانات أو اختار فلتر تاني.</p> : <DataTable label="جدول المستخدمين" columns={columns} rows={filtered} loading={loading && !loadedUsers} empty={!loading && emptyCopy ? <Empty title={emptyCopy.title} body={emptyCopy.body} /> : undefined} onRowClick={r => openUser360(r.uid)} cardRender={r => (
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-brand dark:text-mint">{accountLabel(r).name}</p>
              {accountLabel(r).sub && <p className="block max-w-full break-all text-sm text-slate-500 dark:text-slate-400" dir={/@/.test(accountLabel(r).sub) ? 'ltr' : 'auto'} style={{ textAlign: 'start' }}>{accountLabel(r).sub}</p>}
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{shownOr(PLATFORM_LABELS[r.platform] || r.platform)}{shownOr(r.appVersion, '') ? ` · v${shownOr(r.appVersion, '')}` : ''} · {r.native ? 'التطبيق مثبّت' : 'جلسة ويب'} · آخر ظهور {rel(r.lastSeen || r.firstSeen)}</p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <Badge tone={PROVIDER_LABELS[providerOf(r)] && providerOf(r) !== 'anonymous' ? 'brand' : 'neutral'}>{PROVIDER_LABELS[providerOf(r)] || `قيمة غير معروفة: ${providerOf(r)}`}</Badge>
              {r.pro.isPro && <Badge tone="pro">Pro</Badge>}
            </div>
          </div>)} initialSort={{ key: 'lastAt', dir: 'desc' }} pageSize={PAGE_SIZE} />}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line p-3 text-xs dark:border-night-line">
          <span role="status">{pageFootText({ loaded: loadedUsers, total: d.st?.usersTotal, hasMore: !usersPage.done, done: usersPage.done })}</span>
          {!usersPage.done && <Button onClick={() => onLoadMore && onLoadMore('users')} disabled={!onLoadMore || !!paging || !usersPage.cursor}>{paging === 'users' ? 'بيتحمّل…' : 'حمّل 50 كمان'}</Button>}
        </div>
        {countContradiction({ loaded: loadedUsers, total: d.st?.usersTotal }) && <p role="alert" className="border-t border-line px-3 py-2 text-xs leading-6 text-amber-700 dark:border-night-line dark:text-amber-300">العدّاد رجع {fmtNum(d.st?.usersTotal)} والصفوف المحمّلة {fmtNum(loadedUsers)}: العدّاد أقل من المحمّل، وده تناقض مش رقم بيتعرض كأنه صح.</p>}
      </Card>
      <details className="mt-4 rounded-xl border border-line px-4 py-3 text-sm dark:border-night-line"><summary className="inline-flex min-h-11 cursor-pointer items-center font-bold sm:min-h-0">عن الأرقام وحدودها</summary><p className="mt-2 text-xs leading-6 text-slate-500 dark:text-slate-400">بيتحمّل 50 سجل في المرة على كل الكولكشن بترتيب معرّف السجل، و«حمّل 50 كمان» بيكمّل من نفس المكان لحد آخر سجل — فمفيش سجل مستثنى، لا قديم ولا من غير تاريخ أول ظهور. الترتيب على الشاشة بالأحدث نشاطًا (آخر ظهور)، واللي من غير تاريخ ظهور بييجي في الآخر. الطريقة المحفوظة مش كل طرق حسابات الدخول. اضغط على أي صف لعرض ملفه.</p></details>
      {isOwner&&<details className="mt-4 rounded-xl border border-line px-4 py-3 text-sm dark:border-night-line" data-testid="users-advanced"><summary className="inline-flex min-h-11 cursor-pointer items-center font-bold sm:min-h-0">أدوات متقدمة</summary><div className="mt-3"><UserDirectory onOpen={openUser360}/></div></details>}
    </div>
  )
}
