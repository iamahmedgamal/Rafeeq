import { useEffect, useMemo, useState } from 'react'
import { collection, getDocs, limit, orderBy, query, where } from 'firebase/firestore'
import { db } from '../firebase'
import { Activity, AlertTriangle, Bell, BellRing, Crown, LifeBuoy, RefreshCw, Sparkles, UserPlus, Users, Wifi } from 'lucide-react'
import { BarList, Button, Card, ColumnChart, PageHeader, Segmented, Skeleton, Stat, fmtNum } from './ui'
import { DAY, PLATFORM_LABELS, PROVIDER_LABELS, activeUsers, breakdown, dailySeries, pct, periodDelta, providerOf, toDate } from './analytics'
import { adminApi } from './api'

export default function AdminOverview({ d, proUsersCount, totalEgp, totalUsd, aiStats, setTab, onRefresh, lang = 'ar' }) {
  const [range, setRange] = useState('30')
  const [events, setEvents] = useState(null)
  const [authStats, setAuthStats] = useState(null)
  const [authErr, setAuthErr] = useState('')
  const [extra, setExtra] = useState({ reports: 0, radar: 0 })
  const [ghDownloads, setGhDownloads] = useState(null)
  const days = Number(range)
  const users = d.users || []

  useEffect(() => {
    const since = new Date(Date.now() - 90 * DAY)
    getDocs(query(collection(db, 'events'), where('ts', '>=', since), orderBy('ts', 'desc'), limit(5000)))
      .then(s => setEvents(s.docs.map(x => x.data())))
      .catch(() => setEvents(d.events || []))
    getDocs(query(collection(db, 'communityReports'), where('status', '==', 'open'), limit(100))).then(s => setExtra(e => ({ ...e, reports: s.size }))).catch(() => {})
    getDocs(query(collection(db, 'radarQueue'), limit(100))).then(s => setExtra(e => ({ ...e, radar: s.docs.filter(x => (x.data().status || 'pending') === 'pending').length }))).catch(() => {})
    adminApi('/api/account', { action: 'auth_stats' }).then(r => (r.ok ? setAuthStats(r) : setAuthErr(r.error)))
    fetch('https://api.github.com/repos/iamahmedgamal/Rafeeq-eg/releases').then(r => r.ok ? r.json() : []).then(rels => {
      if (Array.isArray(rels)) {
        const sum = rels.reduce((acc, rel) => acc + (rel.assets || []).reduce((s, a) => s + (Number(a.download_count) || 0), 0), 0)
        setGhDownloads(sum)
      }
    }).catch(() => {})
  }, [])

  const act = useMemo(() => activeUsers(users), [users])
  const newUsers = useMemo(() => periodDelta(users, u => u.firstSeen, 7 * DAY), [users])
  const signups = useMemo(() => dailySeries(users, u => u.firstSeen, days), [users, days])
  const activity = useMemo(() => dailySeries(events || [], e => e.ts, days), [events, days])
  const providers = useMemo(() => {
    if (authStats?.byProvider) return Object.entries(authStats.byProvider).map(([k, v]) => ({ label: PROVIDER_LABELS[k] || k, value: v }))
    return breakdown(users, providerOf, PROVIDER_LABELS)
  }, [authStats, users])
  const platforms = useMemo(() => breakdown(users, u => u.platform, PLATFORM_LABELS), [users])
  const versions = useMemo(() => breakdown(users.filter(u => u.appVersion), u => 'v' + u.appVersion).slice(0, 6), [users])
  const total = d.st?.usersTotal || users.length
  const googleAccountsCount = authStats?.byProvider?.['google.com'] ?? users.filter(u => providerOf(u) === 'google.com').length
  const guestsCount = authStats?.byProvider?.anonymous ?? Math.max(0, (authStats?.total ?? total) - googleAccountsCount)
  const androidDevicesCount = users.filter(u => u.platform === 'android').length
  const installEventsCount = (events || d.events || []).filter(e => e.p === 'install' || e.p === 'apk_download' || e.p === 'landing_download').length
  const totalDownloadsCount = Math.max((ghDownloads || 0) + installEventsCount, androidDevicesCount)
  const pushPct = pct(d.tokensCount || 0, total)
  const openTickets = (d.tickets || []).filter(x => x.status === 'open')
  const pendingPays = (d.payReqs || []).filter(x => x.status === 'pending').length
  const oldestOpen = openTickets.map(x => toDate(x.ts)).filter(Boolean).sort((a, b) => a - b)[0]
  const aiFallbackPct = pct(aiStats?.fallback || 0, aiStats?.total || 0)
  const queue = [
    { k: 'tickets', label: 'تذاكر دعم مفتوحة', n: openTickets.length, note: oldestOpen ? `أقدمها من ${Math.max(1, Math.round((Date.now() - oldestOpen) / 36e5))} ساعة` : '' },
    { k: 'promos', label: 'طلبات دفع معلّقة', n: pendingPays, note: 'تحتاج تأكيد واستلام الكود' },
    { k: 'community', label: 'بلاغات مجتمع مفتوحة', n: extra.reports, note: 'منشورات أو تعليقات مبلّغ عنها' },
    { k: 'radar', label: 'تحديثات بيانات بانتظار المراجعة', n: extra.radar, note: 'من الرادار والمهام التلقائية' }
  ]

  return (
    <div>
      <PageHeader
        title="نظرة عامة"
        subtitle="أرقام حقيقية من قاعدة البيانات. المستخدم النشط = فتح التطبيق خلال الفترة."
        actions={<><Segmented value={range} onChange={setRange} options={[['7', '7 أيام'], ['30', '30 يوم'], ['90', '90 يوم']]} /><Button onClick={onRefresh}><RefreshCw size={14} />تحديث</Button></>}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="حسابات مسجلة بـ Google" value={fmtNum(googleAccountsCount)} icon={Users} foot={`إجمالي السجلات شاملة الزوار: ${fmtNum(authStats?.total ?? total)}`} onClick={() => setTab('users')} />
        <Stat label="زوار بدون حساب (Guests)" value={fmtNum(guestsCount)} icon={UserPlus} foot={`جدد هذا الأسبوع: ${fmtNum(newUsers.cur)}`} delta={newUsers.delta} />
        <Stat label="فاتحين التطبيق (النشطين)" value={fmtNum(act.mau)} icon={Activity} foot={`الآن: ${fmtNum(d.onlineCount || 0)} · اليوم: ${fmtNum(act.dau)} · أسبوعي: ${fmtNum(act.wau)}`} />
        <Stat label="تنزيلات وتثبيت التطبيق (APK)" value={fmtNum(totalDownloadsCount)} icon={Wifi} foot={`أجهزة أندرويد: ${fmtNum(androidDevicesCount)} · GitHub APK: ${fmtNum(ghDownloads || 0)}`} onClick={() => setTab('releases')} />
        <Stat label="مشتركين Pro" value={fmtNum(proUsersCount)} icon={Crown} foot={`${fmtNum(totalEgp)} ج · ${fmtNum(totalUsd)} إجمالي المبيعات`} onClick={() => setTab('promos')} />
        <Stat label="مفعّلين الإشعارات" value={`${pushPct}%`} icon={BellRing} foot={`${fmtNum(d.tokensCount || 0)} جهاز`} onClick={() => setTab('msgs')} />
        <Stat label="تذاكر مفتوحة" value={fmtNum(openTickets.length)} icon={LifeBuoy} tone={openTickets.length ? 'warn' : 'brand'} onClick={() => setTab('tickets')} foot="اضغط للرد" />
        <Stat label="المساعد الذكي (7 أيام)" value={fmtNum(aiStats?.total || 0)} icon={Sparkles} tone={aiFallbackPct > 30 ? 'bad' : 'brand'} foot={`${aiFallbackPct}% ردود احتياطية · ${fmtNum(aiStats?.avgMs || 0)}ms`} onClick={() => setTab('ai')} />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2" title="حسابات جديدة يومياً" subtitle={`آخر ${days} يوم · ${fmtNum(signups.reduce((s, x) => s + x.y, 0))} حساب`}>
          <ColumnChart data={signups} label="حسابات جديدة يومياً" valueLabel="حساب جديد" />
        </Card>
        <Card title="يحتاج انتباهك" subtitle="الطوابير المفتوحة الآن" pad={false}>
          <ul className="divide-y divide-line dark:divide-night-line">
            {queue.map(q => (
              <li key={q.k}>
                <button onClick={() => setTab(q.k)} className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-start hover:bg-paper dark:hover:bg-night">
                  <span className="min-w-0"><span className="block text-[13px] font-semibold text-nile dark:text-white">{q.label}</span>{q.note && <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{q.note}</span>}</span>
                  <span className={'grid h-8 min-w-8 place-items-center rounded-lg px-2 text-sm font-bold rf-num ' + (q.n ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-200' : 'bg-paper text-slate-400 dark:bg-night')}>{fmtNum(q.n)}</span>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2" title="نشاط التطبيق يومياً" subtitle={`أحداث الاستخدام المسجلة (فتح أقسام، زيارات، تثبيت) · آخر ${days} يوم`}>
          {events === null ? <Skeleton className="h-40 w-full" /> : <ColumnChart data={activity} label="نشاط التطبيق" valueLabel="حدث" />}
        </Card>
        <Card title="طريقة التسجيل" subtitle={authStats ? 'من Firebase Authentication مباشرة' : 'من سجل المستخدمين داخل التطبيق'}>
          <BarList items={providers} />
          {!authStats && authErr && <p className="mt-3 rounded-lg bg-paper px-3 py-2 text-[11px] leading-5 text-slate-500 dark:bg-night dark:text-slate-400"><AlertTriangle size={12} className="me-1 inline" />الأرقام الدقيقة من Firebase Auth غير متاحة: {authErr}</p>}
        </Card>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Card title="المنصة"><BarList items={platforms} /></Card>
        <Card title="إصدارات التطبيق المستخدمة" subtitle="آخر إصدار فتح به كل مستخدم"><BarList items={versions} emptyText="لا توجد بيانات إصدار" /></Card>
        <Card title="قمع التحويل" subtitle="من الزيارة لحد الاشتراك">
          <BarList sort={false} format={fmtNum} items={[
            { label: 'زيارات الموقع', value: (events || d.events || []).filter(e => e.p === 'landing_visit').length || 0 },
            { label: 'حسابات', value: total },
            { label: 'سجّلوا بجوجل', value: authStats?.byProvider?.['google.com'] ?? users.filter(u => providerOf(u) === 'google.com').length },
            { label: 'فعّلوا الإشعارات', value: d.tokensCount || 0 },
            { label: 'Pro', value: proUsersCount }
          ]} />
        </Card>
      </div>
      <p className="mt-4 flex items-center gap-1.5 text-[11px] text-slate-400"><Bell size={12} />سجلات المستخدمين المعروضة: أول {fmtNum(users.length)} من {fmtNum(total)}. الإجماليات من عدّاد قاعدة البيانات.</p>
    </div>
  )
}
