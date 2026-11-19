import { useEffect, useMemo, useState } from 'react'
import { collection, getCountFromServer, getDocs, limit, orderBy, query, where } from 'firebase/firestore'
import { db } from '../firebase'
import { Activity, AlertTriangle, Bell, BellRing, Crown, LifeBuoy, RefreshCw, Sparkles, UserPlus, Users, Wifi } from 'lucide-react'
import { BarList, Button, Card, ColumnChart, PageHeader, Segmented, Skeleton, Stat, fmtNum } from './ui'
import { DAY, PLATFORM_LABELS, PROVIDER_LABELS, activeUsers, breakdown, dailySeries, pct, periodDelta, providerOf } from './analytics'
import { adminApi } from './api'
import { REVIEW_STATES } from './paymentMetrics'

const QUEUES = [
  { tab: 'tickets', collection: 'tickets', status: 'open', label: 'تذاكر دعم مفتوحة' },
  { tab: 'promos', collection: 'paymentRequests', statuses: REVIEW_STATES, label: 'طلبات دفع مستنية المراجعة' },
  { tab: 'community', collection: 'communityReports', status: 'open', label: 'بلاغات مجتمع مفتوحة' },
  { tab: 'radar', collection: 'radarQueue', status: 'pending', label: 'تحديثات بيانات مستنية المراجعة' }
]

export default function AdminOverview({ allowedTabs, d, proUsersCount, totalEgp, totalUsd, aiStats, setTab, onRefresh, lang = 'ar' }) {
  const [range, setRange] = useState('30')
  const [events, setEvents] = useState(null)
  const [authStats, setAuthStats] = useState(null)
  const [authErr, setAuthErr] = useState('')
  const [queueCounts, setQueueCounts] = useState({})
  const [refresh, setRefresh] = useState(0)
  const [ghDownloads, setGhDownloads] = useState(null)
  const days = Number(range)
  const users = d.users || []

  useEffect(() => {
    const since = new Date(Date.now() - 90 * DAY)
    getDocs(query(collection(db, 'events'), where('ts', '>=', since), orderBy('ts', 'desc'), limit(5000)))
      .then(s => setEvents(s.docs.map(x => x.data())))
      .catch(() => setEvents(d.events || []))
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
  const androidDevicesCount = users.filter(u => u.native === true).length
  const installEventsCount = (events || d.events || []).filter(e => e.p === 'install' || e.p === 'apk_download' || e.p === 'landing_download').length
  const totalDownloadsCount = Math.max((ghDownloads || 0) + installEventsCount, androidDevicesCount)
  const pushPct = pct(d.tokensCount || 0, total)
  const queue = QUEUES.filter(item => allowedTabs.includes(item.tab))
  const openTickets = queueCounts.tickets
  const aiFallbackPct = pct(aiStats?.fallback || 0, aiStats?.total || 0)
  const queueKey = allowedTabs.join(',')

  useEffect(() => {
    let active = true
    setQueueCounts({})
    const allowed = queueKey.split(',')
    for (const item of QUEUES.filter(entry => allowed.includes(entry.tab))) {
      const records = query(collection(db, item.collection),
        item.statuses ? where('status', 'in', item.statuses) : where('status', '==', item.status))
      getCountFromServer(records).then(snapshot => snapshot.data().count).catch(() => null).then(count => {
        if (active) setQueueCounts(counts => ({ ...counts, [item.tab]: count }))
      })
    }
    return () => { active = false }
  }, [queueKey, refresh])

  return (
    <div>
      <PageHeader
        title="نظرة عامة"
        subtitle="أرقام حقيقية من قاعدة البيانات. المستخدم النشط = فتح التطبيق خلال الفترة."
        actions={<><Segmented value={range} onChange={setRange} options={[['7', '7 أيام'], ['30', '30 يوم'], ['90', '90 يوم']]} /><Button onClick={() => { setRefresh(value => value + 1); onRefresh() }}><RefreshCw size={14} />تحديث</Button></>}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="حسابات مسجلة بـ Google" value={fmtNum(googleAccountsCount)} icon={Users} foot={`إجمالي السجلات شاملة الزوار: ${fmtNum(authStats?.total ?? total)}`} onClick={allowedTabs.includes('users') ? () => setTab('users') : undefined} />
        <Stat label="زوار بدون حساب (Guests)" value={fmtNum(guestsCount)} icon={UserPlus} foot={`جدد هذا الأسبوع: ${fmtNum(newUsers.cur)}`} delta={newUsers.delta} />
        <Stat label="فاتحين التطبيق (النشطين)" value={fmtNum(act.mau)} icon={Activity} foot={`الآن: ${fmtNum(d.onlineCount || 0)} · اليوم: ${fmtNum(act.dau)} · أسبوعي: ${fmtNum(act.wau)}`} />
        <Stat label="تنزيلات وتثبيت التطبيق (APK)" value={fmtNum(totalDownloadsCount)} icon={Wifi} foot={`أجهزة أندرويد: ${fmtNum(androidDevicesCount)} · GitHub APK: ${fmtNum(ghDownloads || 0)}`} onClick={allowedTabs.includes('releases') ? () => setTab('releases') : undefined} />
        <Stat label="مشتركين Pro" value={fmtNum(proUsersCount)} icon={Crown} foot={allowedTabs.includes('promos') ? `مدفوعات مؤكدة في آخر ٢٠٠ طلب: ${fmtNum(totalEgp)} ج · ${fmtNum(totalUsd)} $` : undefined} onClick={allowedTabs.includes('promos') ? () => setTab('promos') : undefined} />
        <Stat label="مفعّلين الإشعارات" value={`${pushPct}%`} icon={BellRing} foot={`${fmtNum(d.tokensCount || 0)} جهاز`} onClick={allowedTabs.includes('msgs') ? () => setTab('msgs') : undefined} />
        <Stat label="تذاكر مفتوحة" value={openTickets == null ? '—' : fmtNum(openTickets)} icon={LifeBuoy} tone={openTickets ? 'warn' : 'brand'} onClick={allowedTabs.includes('tickets') ? () => setTab('tickets') : undefined} />
        <Stat label="المساعد الذكي (7 أيام)" value={fmtNum(aiStats?.total || 0)} icon={Sparkles} tone={aiFallbackPct > 30 ? 'bad' : 'brand'} foot={`${aiFallbackPct}% ردود احتياطية · ${fmtNum(aiStats?.avgMs || 0)}ms`} onClick={allowedTabs.includes('ai') ? () => setTab('ai') : undefined} />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2" title="حسابات جديدة يومياً" subtitle={`آخر ${days} يوم · ${fmtNum(signups.reduce((s, x) => s + x.y, 0))} حساب`}>
          <ColumnChart data={signups} label="حسابات جديدة يومياً" valueLabel="حساب جديد" />
        </Card>
        {queue.length > 0 && <Card title="مستني المراجعة" pad={false}>
          <ul className="divide-y divide-line dark:divide-night-line">
            {queue.map(item => {
              const count = queueCounts[item.tab]
              return <li key={item.tab}>
                <button onClick={() => setTab(item.tab)} className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-start hover:bg-paper dark:hover:bg-night">
                  <span className="min-w-0 text-[13px] font-semibold text-nile dark:text-white">{item.label}</span>
                  <span className="shrink-0 text-sm font-bold text-brand dark:text-mint">{count === undefined ? 'جاري التحميل' : count === null ? 'العدد مش متاح' : fmtNum(count)}</span>
                </button>
              </li>
            })}
          </ul>
        </Card>}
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
