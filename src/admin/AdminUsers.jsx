import {sourceHasData, sourceMessage} from './sourceStatus'
import { useUiState } from './sessionUiState'
import { loadedShareFoot, totalFoot } from './userStatsFoot.js'
import {arDateTime} from '../utils/dateFormat.js'
import {computeSubscriptionStatus} from '../utils/proLogic.js'
import UserDirectory from './UserDirectory.jsx'
import { USER_EXPORT_HEADERS, publicUserRow } from './reportExport'
import { catalogSearchKey } from '../utils/catalogBrowse'
import { useMemo, useEffect, useRef, useState } from 'react'
import { ChevronDown, Download, Search } from 'lucide-react'
import { Badge, Button, Card, DataTable, Empty, PageHeader, Segmented, Stat, fmtNum, inputCls } from './ui'
import { useMetricClock } from './useMetricClock'
import { useAdminSummary } from './useAdminSummary.js'
import { isStale } from './summaryModel.js'
import { PLATFORM_LABELS, PROVIDER_LABELS, activeUsers, providerOf, toDate, userActivitySegment } from './analytics'
import { accountLabel, shownOr } from './userRowLabel'
import { PAGE_SIZE, countContradiction } from './pagedSources'
import { usersEmptyCopy } from './usersEmptyState.js'
import { adminDir, adminText } from './adminI18n.js'

const rel = (v, lang='ar') => {
  const at=(ar,vars)=>adminText(lang,ar,vars)
  const d = toDate(v); if (!d) return at('مش مسجل')
  if (d.getTime() > Date.now()) return at('تاريخ مستقبلي')
  const mins = Math.floor((Date.now() - d.getTime()) / 6e4)
  if (mins < 1) return at('من أقل من دقيقة')
  // Arabic spells out one and two, so the numeral is dropped there and kept from three up: «من ساعتين», «من 3 ساعات».
  // The unit word already carries the dual, so «من 2 ساعتين» reads as machine Arabic.
  if (mins < 60) return mins === 1 ? at('من دقيقة') : mins === 2 ? at('من دقيقتين') : at('من {n} دقيقة',{n:mins})
  const h = Math.floor(mins / 60)
  if (h < 24) return h === 1 ? at('من ساعة') : h === 2 ? at('من ساعتين') : at('من {n} ساعة',{n:h})
  const dd = Math.round(h / 24)
  return dd < 60 ? (dd === 1 ? at('من يوم') : dd === 2 ? at('من يومين') : at('من {n} يوم',{n:dd})) : arDateTime(d, { time: false, lang })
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

export default function AdminUsers({ canReadSubscriptions = false, d, loading, reload, openUser360, exportCsv, isOwner = false, pageInfo, onLoadMore, paging, lang='ar' }) {
  const at=(ar,vars)=>adminText(lang,ar,vars)
  const metricNow = useMetricClock()
  const [q, setQ] = useUiState('users.q', '')
  // Opens on Google. Ahmed asked for this on 9 Dec 2026: «عايز الديفولت هو جوجل يظهرلي بدال كله». A review series
  // flipped it back to «الكل» on 15 Dec on the argument that a filter applied on open hides the rest of the records;
  // the owner asked for Google, so Google is the default and the test that records his words pins it. The count line
  // still prints the slice and the server total whatever the filter is, and «شوف الكل» drops the filter in one press.
  // The default view is Google, in Ahmed's own words on 9 Dec 2026: «انا عايز الديفولت هو جوجل يظهرلي بدال كله، يعني كل
  // اللي مسجل بجوجل يظهرلي هنا». The 23 Dec review found a first-time admin staring at «مفيش صف مطابق» beside 1,261
  // accounts, so the screen answers that without touching the default: a banner over the table names the filter, how
  // many rows it matched in what is loaded, and offers one button back to every method.
  const [prov, setProv] = useState('google.com')
  // A provider filter that counts the first page only would print «6 من 50» and read as 12% of the population. While a
  // provider is selected the screen pages the rest in by itself, up to a guard, so the number under the toolbar is a
  // count over every loaded record; until it finishes, the line says pages are still missing.
  const autoLoadRef = useRef(0)
  const { summary, state: summaryState, reload: reloadSummary } = useAdminSummary()
  const [seg, setSeg] = useUiState('users.seg', 'all')
  const profiles = useMemo(() => new Map((d.cProfs || []).map(p => [p.uid, p])), [d.cProfs])
  // Pro comes from the subscription record. The profile's isPro flag is written on grant and never cleared on
  // expiry, so counting it would show lapsed accounts as Pro.
  const subs = useMemo(() => new Map((d.subs || []).map(s => [s.uid, s])), [d.subs])
  // A person's records are looked up by id for the people on screen. Until that lookup answered for a row, the row
  // says unread; «no record» is printed only when the server answered and there is none.
  const recordsRead = useMemo(() => new Set(canReadSubscriptions ? d.recordUids || [] : []), [d.recordUids, canReadSubscriptions])
  const rows = useMemo(() => (d.users || []).map(u => {
    const cp = profiles.get(u.uid) || {}
    return { ...u, id: u.uid, displayName: cp.displayName || u.name || '', username: cp.username || '', sub: recordsRead.has(u.uid) ? subs.get(u.uid) || null : null, recordsRead: recordsRead.has(u.uid), pro: computeSubscriptionStatus(recordsRead.has(u.uid) ? subs.get(u.uid) : null), points: cp.points==null||!Number.isFinite(Number(cp.points))?null:Number(cp.points), referrals: cp.referralsCount==null||!Number.isFinite(Number(cp.referralsCount))?null:Number(cp.referralsCount), provider: providerOf(u), firstAt: toDate(u.firstSeen)?.getTime() || 0, lastAt: toDate(u.lastSeen || u.firstSeen)?.getTime() || 0 }
  }).sort(byLastSeen), [d.users, profiles, subs, recordsRead])

  const usersPage = (pageInfo && pageInfo('users')) || {}
  // 22 Dec 2026: this used to page the whole collection in by itself - 26 pages, 1,261 records, on the first open -
  // which is exactly the read budget the gate above exists to protect. The Google default stays (Ahmed, 9 Dec), and the
  // rest of the pages come in only when someone asks for them, from the button under the count line.
  useEffect(() => { autoLoadRef.current = 0 }, [prov])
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
  const provRows = prov === 'all' ? rows.length : rows.filter(r => r.provider === prov).length
  // The loaded page is a slice: «8 من 1,238» would say eight people sign in with Google when the server summary says 37.
  // The line shows the slice and the server's own count side by side, and «شوف الكل» drops the filter.
  const providerServerCount = prov === 'google.com' ? (Number.isFinite(summary?.usersGoogle) ? summary.usersGoogle : null)
    : prov === 'anonymous' ? (Number.isFinite(summary?.usersAnonymous) ? summary.usersAnonymous : null)
      : prov === 'password' ? (Number.isFinite(summary?.usersPassword) ? summary.usersPassword : null) : null
  // A filter that matched nothing is not an empty database. Say which page the filter ran on and what to try.
  // A filtered view that matched nothing in what is loaded: one banner says it, and the count line and the table's
  // empty state stay out of the way.
  const filterMatchesNothing = prov !== 'all' && !loading && provRows === 0
  const emptyCopy = usersEmptyCopy({ prov, seg, search: q, loaded: loadedUsers, total: d.st?.usersTotal, lang })

  const columns = [
    { key: 'displayName', label: at('الحساب'), render: r => { const label = accountLabel(r,lang); return (
      <div className="min-w-0">
        <button type="button" className="flex min-h-11 max-w-full items-center truncate text-start font-semibold text-brand hover:underline dark:text-mint sm:min-h-9" onClick={event=>{event.stopPropagation();openUser360(r.uid)}}>{label.name}{r.username && <span className="mx-1.5 text-xs font-normal text-brand" dir="ltr">@{r.username}</span>}</button>
        {label.sub && <p className="truncate text-sm text-slate-500 dark:text-slate-400" dir="auto" style={{ textAlign: 'start' }}>{label.sub}</p>}
      </div>) } },
    { key: 'provider', label: at('طريقة الدخول'), render: r => <Badge tone={PROVIDER_LABELS[providerOf(r)] && providerOf(r) !== 'anonymous' ? 'brand' : 'neutral'}>{at(PROVIDER_LABELS[providerOf(r)]||'') || at('قيمة غير معروفة: {value}',{value:providerOf(r)})}</Badge> },
    { key: 'platform', label: at('نظام جهاز آخر دخول'), render: r => <span className="text-sm">{at(shownOr(PLATFORM_LABELS[r.platform] || r.platform))}{shownOr(r.appVersion, '') ? ` · v${shownOr(r.appVersion, '')}` : ''}</span> },
    { key: 'isPro', label: at('الباقة'), sort: r => (r.pro.isPro ? 1 : 0), render: r => (r.pro.isPro ? <Badge tone="pro">Pro</Badge> : <span className="text-sm text-slate-600 dark:text-slate-400">{r.recordsRead ? (r.sub ? (r.pro.tier === 'expired' ? at('منتهي{when}',{when:r.pro.expiresAt?' '+arDateTime(r.pro.expiresAt,{time:false,timeZone:'Africa/Cairo',lang}):''}) : at('مجاني')) : at('مفيش سجل اشتراك')) : <span className="text-slate-500 italic dark:text-slate-400" title={at('سجل الاشتراك لسه ما اتقراش')}>{at('لسه ما اتقراش')}</span>}</span>) },
    // Muse's Users note: «لسه» sat next to «0» with nothing saying they are different things. An unread profile is not
    // a zero, so the cell says which one it is when the number is missing.
    { key: 'points', label: at('النقاط'), align: 'end', render: r => profiles.has(r.uid)
      ? <span className="rf-num">{fmtNum(r.points,lang)}</span>
      : <span className="italic text-slate-500 dark:text-slate-400" title={at('ملف الحساب لسه ما اتقراش، فالنقاط مش معروفة — افتح الملف لتحميلها')}>{at('لسه ما اتقرأش')}</span> },
    { key: 'firstAt', label: at('أول دخول'), render: r => <span className="text-sm text-slate-500">{rel(r.firstSeen,lang)}</span> },
    { key: 'lastAt', label: at('آخر ظهور'), render: r => <span className="text-sm">{rel(r.lastSeen || r.firstSeen,lang)}</span> },
    { key: 'open', label: at('الإجراء'), sortable: false, render: () => <span className="whitespace-nowrap text-xs font-bold text-brand dark:text-mint">{at('افتح الملف')} <span aria-hidden="true">{lang==='en'?'›':'‹'}</span></span> }
  ]

  if (!d.usersLoaded) return <div dir={adminDir(lang)}>
    <PageHeader title={at(at('المستخدمون'))} actions={<Button onClick={reload} disabled={loading}>{at(at('تحديث البيانات'))}</Button>} />
    {isOwner&&<details className="mt-4 rounded-xl border border-line p-3 dark:border-night-line"><summary className="inline-flex min-h-11 cursor-pointer items-center py-3.5 -my-3.5 font-bold sm:min-h-0">{at(at('أدوات متقدمة'))}</summary><UserDirectory lang={lang} onOpen={openUser360}/></details>}<Card>{loading?<p role="status" className="text-sm">{at(at('جاري تحميل المستخدمين…'))}</p>:<p role="alert" className="text-sm text-rose-700 dark:text-rose-300">{at(sourceMessage(d.sources?.users))||at('سجلات المستخدمين ما اتحمّلتش. اتأكد من الاتصال وحاول تاني.')}</p>}</Card>
  </div>

  return (
    <div dir={adminDir(lang)}>
      <PageHeader title={at(at('المستخدمون'))} subtitle={at('كل سجلات الحساب: المسجّلين والزوار بدون حساب. اضغط على أي صف لعرض ملفه.')}
        actions={<><Button onClick={reload} disabled={loading}>{at(at('تحديث البيانات'))}</Button><details className="relative"><summary className="inline-flex min-h-11 cursor-pointer list-none select-none items-center gap-1 rounded-xl border border-line bg-white px-3 py-1.5 text-xs font-bold text-nile shadow-sm transition-colors hover:bg-paper dark:border-night-line dark:bg-night-2 dark:text-slate-200 dark:hover:bg-night sm:min-h-9 [&::-webkit-details-marker]:hidden">{at(at('المزيد'))}<ChevronDown size={14} aria-hidden="true" /></summary><div className="absolute end-0 z-20 min-w-48 rounded-xl border border-line bg-white p-2 shadow-lg dark:border-night-line dark:bg-night-2"><Button disabled={proFilterUnavailable || !filtered.length} title={proFilterUnavailable?at('ملفات المجتمع ما اتحمّلتش؛ فلتر Pro مش متاح دلوقتي. حدّث البيانات أو اختار فلتر تاني.'):!filtered.length?at('بحث في المحمّل: بالاسم أو البريد أو المعرّف'):undefined} onClick={() => exportCsv(`rafeeq-users-${new Date().toISOString().slice(0,10)}.csv`, USER_EXPORT_HEADERS.map(h=>at(h)), filtered.map(publicUserRow))}><Download size={14} />{at('تصدير المعروض في المحمّل ({n} سجل، CSV)',{n:fmtNum(filtered.length)})}</Button></div></details></>} />
      {/* Only the two numbers counted on the whole set get a card. Google and 30-day activity are read off the loaded
          page, so they sit together on one sample line that says so, instead of wearing a card that reads as a total. */}
      <div className="mt-4 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
        <Stat lang={lang} label={at('سجلات محمّلة')} value={fmtNum(rows.length, lang)} foot={totalFoot(sourceHasData(d.sources?.usersTotal), d.st?.usersTotal, fmtNum, lang)} />
        <Stat lang={lang} label={at('اشتراكات Pro فعّالة')} value={fmtNum(Number.isFinite(d.st?.subsCount) ? d.st.subsCount : null, lang)} foot={Number.isFinite(d.st?.subsCount) ? at('من عدّاد الخادم للاشتراكات الفعّالة') : at(sourceMessage(d.sources?.subsCount)) || at('لسه')} />
      </div>
      <p className="mt-3 rounded-xl border border-dashed border-slate-300 px-3 py-2 text-xs leading-6 text-slate-600 dark:border-slate-600 dark:text-slate-300" role="status">{at('من السجلات المحمّلة ({n}): حسابات Google {google} ({share})، ونشطون اليوم {dau}',{n:fmtNum(rows.length),google:fmtNum(google),share:loadedShareFoot(rows.length,google,fmtNum,lang),dau:fmtNum(act.dau)})}</p>
      {/* The rest of the pages are a press, not an open: the count above is the loaded slice, and this says so. */}
      {!usersPage.done && onLoadMore && <button type="button" disabled={paging} onClick={() => onLoadMore('users')} className="mt-2 inline-flex min-h-11 items-center rounded-xl border border-line px-3 text-xs font-bold disabled:opacity-60 dark:border-night-line">{paging ? at('بيتحمّل…') : at('حمّل 50 كمان')}</button>}
      <Card className="mt-4" pad={false}>
        {summary && <p className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2 text-xs text-slate-600 dark:border-night-line dark:text-slate-300" role="status">
          <span>{summary.live ? at('الملخص العام: قراءة حالية من الخادم') : at('الملخص العام: أرقام محفوظة من قراءة سابقة')} · {at('آخر تحديث')} {arDateTime(summary.asOf,{lang}) || at('مفيش وقت مسجل')}{!summary.live && isStale(summary) ? at(' · قديم') : ''}</span>
          {!summary.live && <Button variant="ghost" onClick={reloadSummary} disabled={summaryState === 'loading'}>{summaryState === 'loading' ? at('بيتحمّل…') : at('حدّث الملخص')}</Button>}
        </p>}
        {!summary && summaryState === 'offline' && <p className="border-b border-line px-3 py-2 text-xs text-amber-700 dark:border-night-line dark:text-amber-300" role="status">{at(at('حالة تحديث الملخص العام غير متاحة حالياً؛ الأرقام أسفل من المصادر المحددة بجانب كل رقم.'))}</p>}
        <div className="flex flex-col gap-2 border-b border-line p-3 dark:border-night-line sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative w-full min-w-0 sm:flex-1 sm:basis-56">
            <Search size={15} className="pointer-events-none absolute top-1/2 -translate-y-1/2 text-slate-600 dark:text-slate-400 [inset-inline-start:12px]" />
            <input type="search" dir="auto" aria-label={at('بحث في السجلات المحمّلة')} value={q} onChange={e => setQ(e.target.value)} placeholder={at('بحث في المحمّل: بالاسم أو البريد أو المعرّف')} className={inputCls + ' ps-9'} />
          </div>
          <label className="flex items-center gap-2"><span className="shrink-0 text-xs font-bold text-slate-500 dark:text-slate-400">{at('طريقة الدخول')}</span><select value={prov} onChange={e => setProv(e.target.value)} className={inputCls.replace('w-full', 'w-full sm:w-auto sm:min-w-[170px]')} aria-label={at('طريقة الدخول')}>
            <option value="all">{at(at('كل طرق التسجيل'))}</option><option value="google.com">{at(at('حسابات Google بس'))}</option>
            {Object.entries(PROVIDER_LABELS).filter(([k]) => k !== 'google.com').map(([k, l]) => <option key={k} value={k}>{at(l)}</option>)}
          </select></label>
          <div className="-mx-1 flex max-w-full items-center gap-2 overflow-x-auto px-1 pb-0.5 sm:mx-0 sm:overflow-visible sm:px-0"><span className="shrink-0 text-xs font-bold text-slate-500 dark:text-slate-400">{at('الحالة')}</span><Segmented value={seg} onChange={setSeg} options={[['all', at('الكل')], ['active', at('نشط')], ['dormant', at('خامل')], ['pro', 'Pro']]} /></div>
        </div>
{prov !== 'all' && !filterMatchesNothing && <p data-testid="users-count-line" className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-1.5 text-xs font-semibold text-slate-600 dark:border-night-line dark:text-slate-300"><span>{at('{provider} — من الصفوف المحمّلة ({loaded} صف): {rows}{share}{more}',{provider:at(PROVIDER_LABELS[prov]||prov),loaded:fmtNum(rows.length),rows:fmtNum(provRows),share:rows.length?at(' · {share}% من المحمّل',{share:fmtNum(Math.round((provRows/rows.length)*100))}):'',more:usersPage.done?'':at(' · لسه فيه صفحات مش محمّلة')})}{providerServerCount!=null?at(' · على الخادم: {n} حساب بالطريقة دي',{n:fmtNum(providerServerCount)}):''}{Number.isFinite(d.st?.usersTotal)?at(' · إجمالي الحسابات على الخادم — كل الطرق: {n}',{n:fmtNum(d.st.usersTotal)}):at(' · إجمالي الحسابات على الخادم مش متاح دلوقتي')}</span><Button variant="ghost" onClick={() => setProv('all')}>{at(at('شوف الكل'))}</Button></p>}
        {d.recordsError&&<p role="alert" className="border-b border-line px-3 py-2 text-xs leading-6 text-amber-700 dark:border-night-line dark:text-amber-300">{at(sourceMessage(d.recordsError))}</p>}
        {/* 23 Dec 2026: an empty table under a filter looks like an empty account list. This says which filter is on, how
            many rows it matched out of what is loaded, and gives one button back to every sign-in method. */}
        {/* 23 Dec 2026: the same sentence was on the screen three times - this banner, the count line below it, and the
            table's own empty state. It is said once, here, and the other two stay quiet while it is showing. */}
        {filterMatchesNothing && <div role="status" data-testid="users-filter-banner" className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs leading-6 text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200"><span>{at('الفلتر على {provider} — {rows} من {loaded} صف محمّل. مفيش حساب بالطريقة دي في اللي اتحمّل لحد دلوقتي.',{provider:at(PROVIDER_LABELS[prov]||prov),rows:fmtNum(provRows),loaded:fmtNum(rows.length)})}</span><Button size="sm" onClick={() => setProv('all')}>{at('اعرض كل طرق التسجيل')}</Button></div>}
        {proFilterUnavailable ? <p role="alert" className="p-4 text-sm text-rose-700 dark:text-rose-300">{at(at('ملفات المجتمع ما اتحمّلتش؛ فلتر Pro مش متاح دلوقتي. حدّث البيانات أو اختار فلتر تاني.'))}</p> : <DataTable lang={lang} label={at('جدول المستخدمين')} columns={columns} rows={filtered} loading={loading && !loadedUsers} empty={!loading && !filterMatchesNothing && emptyCopy ? <Empty title={emptyCopy.title} body={emptyCopy.body} /> : undefined} onRowClick={r => openUser360(r.uid)} cardRender={r => (
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-brand dark:text-mint">{accountLabel(r,lang).name}</p>
              {accountLabel(r,lang).sub && <p className="block max-w-full break-all text-sm text-slate-500 dark:text-slate-400" dir={/@/.test(accountLabel(r,lang).sub) ? 'ltr' : 'auto'} style={{ textAlign: 'start' }}>{accountLabel(r,lang).sub}</p>}
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{at(shownOr(PLATFORM_LABELS[r.platform] || r.platform))}{shownOr(r.appVersion, '') ? ` · v${shownOr(r.appVersion, '')}` : ''} · {r.native ? at('التطبيق مثبّت') : at('جلسة ويب')} · {at('آخر ظهور')} {rel(r.lastSeen || r.firstSeen,lang)}</p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <Badge tone={PROVIDER_LABELS[providerOf(r)] && providerOf(r) !== 'anonymous' ? 'brand' : 'neutral'}>{at(PROVIDER_LABELS[providerOf(r)]||'') || at('قيمة غير معروفة: {value}',{value:providerOf(r)})}</Badge>
              {r.pro.isPro && <Badge tone="pro">Pro</Badge>}
            </div>
          </div>)} initialSort={{ key: 'lastAt', dir: 'desc' }} pageSize={PAGE_SIZE} />}
        {!usersPage.done && <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line p-3 text-xs dark:border-night-line">
          <Button onClick={() => onLoadMore && onLoadMore('users')} disabled={!onLoadMore || !!paging || !usersPage.cursor} title={!onLoadMore||!usersPage.cursor?at('لسه ما اتقراش'):paging&&paging!=='users'?at('بيتحمّل…'):undefined}>{paging === 'users' ? at('بيتحمّل…') : at('حمّل 50 كمان')}</Button>
        </div>}
        {countContradiction({ loaded: loadedUsers, total: d.st?.usersTotal }) && <p role="alert" className="border-t border-line px-3 py-2 text-xs leading-6 text-amber-700 dark:border-night-line dark:text-amber-300">{at('العدّاد رجع {total} والصفوف المحمّلة {loaded}: العدّاد أقل من المحمّل، وده تناقض مش رقم بيتعرض كأنه صح.',{total:fmtNum(d.st?.usersTotal),loaded:fmtNum(loadedUsers)})}</p>}
      </Card>
      <details className="mt-4 rounded-xl border border-line px-4 py-3 text-sm dark:border-night-line"><summary className="inline-flex min-h-11 cursor-pointer items-center py-3.5 -my-3.5 font-bold sm:min-h-0">{at(at('عن الأرقام وحدودها'))}</summary><p className="mt-2 text-xs leading-6 text-slate-500 dark:text-slate-400">{at(at('بيتحمّل 50 سجل في المرة على كل الكولكشن بترتيب معرّف السجل، و«حمّل 50 كمان» بيكمّل من نفس المكان لحد آخر سجل — فمفيش سجل مستثنى، لا قديم ولا من غير تاريخ أول ظهور. الترتيب على الشاشة بالأحدث نشاطًا (آخر ظهور)، واللي من غير تاريخ ظهور بييجي في الآخر. طريقة الدخول المسجلة في السجل مش كل طرق الدخول المرتبطة بالحساب. اضغط على أي صف لعرض ملفه.'))}</p></details>
      {isOwner&&<details className="mt-4 rounded-xl border border-line px-4 py-3 text-sm dark:border-night-line" data-testid="users-advanced"><summary className="inline-flex min-h-11 cursor-pointer items-center py-3.5 -my-3.5 font-bold sm:min-h-0">{at(at('أدوات متقدمة'))}</summary><div className="mt-3"><UserDirectory lang={lang} onOpen={openUser360}/></div></details>}
    </div>
  )
}
