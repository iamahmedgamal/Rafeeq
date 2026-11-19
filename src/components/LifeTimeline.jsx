import { useEffect, useMemo, useState } from 'react'
import { BookOpen, CalendarClock, ChevronLeft, CloudSun, DollarSign, FileWarning, Landmark, Pill, ShieldCheck, Sparkles, Syringe, Train } from 'lucide-react'
import { FAMILY_VACCINES } from '../data/family'
import { fetchCairoWeather, fetchExchangeRates } from '../utils/freeApis'
import { METRO_STATION_COORDS } from '../data/transit'
import { getCurrentCoords } from '../utils/location'

function readJson(key, fb) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fb
  } catch {
    return fb
  }
}

async function readVaultSummaries() {
  if (typeof window === 'undefined' || !('indexedDB' in window)) return []
  return new Promise(resolve => {
    try {
      const req = indexedDB.open('rafeeq_vault_db', 2)
      req.onerror = () => resolve([])
      req.onsuccess = () => {
        const db = req.result
        if (!db.objectStoreNames.contains('docs')) { db.close(); resolve([]); return }
        const tx = db.transaction('docs', 'readonly')
        const get = tx.objectStore('docs').getAll()
        get.onsuccess = () => { resolve(get.result || []); db.close() }
        get.onerror = () => { resolve([]); db.close() }
      }
    } catch { resolve([]) }
  })
}

export default function LifeTimeline({ onNavigate }) {
  const [vaultDocs, setVaultDocs] = useState([])
  const [weather, setWeather] = useState(null)
  const [fx, setFx] = useState(null)
  const [nearestMetro, setNearestMetro] = useState(null)
  const [quickModalOpen, setQuickModalOpen] = useState(false)

  useEffect(() => {
    let live = true
    readVaultSummaries().then(rows => { if (live) setVaultDocs(rows) })
    fetchCairoWeather().then(w => { if (live && w) setWeather(w) }).catch(() => {})
    fetchExchangeRates().then(f => { if (live && f) setFx(f) }).catch(() => {})
    return () => { live = false }
  }, [])


  const locateNearestStation = async () => {
    try {
      const pos = await getCurrentCoords()
      if (!pos?.lat || !pos?.lng) return
      let best = null
      for (const [name, coords] of Object.entries(METRO_STATION_COORDS || {})) {
        const [lat, lng] = coords
        const dKm = Math.hypot((lat - pos.lat) * 111, (lng - pos.lng) * 96)
        if (!best || dKm < best.dKm) best = { name, dKm: Math.round(dKm * 10) / 10 }
      }
      if (best) setNearestMetro(best)
    } catch {}
  }

  const mushafPage = useMemo(() => {
    const p = Number(readJson('rafeeq_last_mushaf_page', 1))
    return Number.isFinite(p) && p >= 1 && p <= 604 ? p : 1
  }, [])

  const savedRoutes = useMemo(() => {
    const r = readJson('rfq_metro_saved', readJson('rfq_saved_metro', []))
    return Array.isArray(r) ? r : []
  }, [])

  const items = useMemo(() => {
    const list = []
    const now = Date.now()

    // 1. Vault expiry summaries read locally from the vault IndexedDB database
    if (Array.isArray(vaultDocs)) {
      vaultDocs.forEach(d => {
        if (!d?.expiry) return
        const days = Math.ceil((new Date(d.expiry).getTime() - now) / 86400000)
        if (days <= 60) {
          list.push({
            id: 'vault-' + d.id,
            type: 'vault',
            title: d.title || 'مستند في الخزنة',
            sub: days < 0 ? 'منتهي الصلاحية — يُنصح بالتجديد' : `متبقي ${days} يوم على الانتهاء`,
            urgent: days <= 14,
            target: 'vault'
          })
        }
      })
    }

    // 2. Active family medications (count only — no sensitive drug names exposed on Home)
    const meds = readJson('rfq_fam_meds', [])
    const activeMeds = Array.isArray(meds) ? meds.filter(m => m.ongoing || (m.taken || 0) < (m.total || 0)) : []
    if (activeMeds.length > 0) {
      list.push({
        id: 'meds-active',
        type: 'med',
        title: `لديك ${activeMeds.length} جدول دواء نشط للأسرة`,
        sub: 'افتح ملف الأسرة لمتابعة المواعيد والجرعات المسجلة',
        urgent: false,
        target: 'family'
      })
    }

    // 3. Pending MOH mandatory vaccines for registered children
    const members = readJson('rfq_fam_members', [])
    const children = Array.isArray(members) ? members.filter(m => m.relation === 'طفل' && m.birthDate) : []
    if (children.length > 0) {
      const child = children[0]
      const doneArr = Array.isArray(child.vaccines) ? child.vaccines : []
      let nextVac = null
      for (const st of FAMILY_VACCINES) {
        const pending = (st.mandatory || []).find(v => !doneArr.includes(v.id))
        if (pending) {
          nextVac = { stage: st.label, name: pending.name }
          break
        }
      }
      if (nextVac) {
        list.push({
          id: 'vac-next-' + child.id,
          type: 'vac',
          title: `تطعيم قادم (${nextVac.stage}): ${nextVac.name}`,
          sub: `${child.name} · تطعيم وزارة الصحة`,
          urgent: false,
          target: 'family'
        })
      }
    }

    return list.slice(0, 4)
  }, [vaultDocs])

  const iconFor = type => {
    if (type === 'vault') return <FileWarning size={16} className="text-gold" />
    if (type === 'med') return <Pill size={16} className="text-coral" />
    return <Syringe size={16} className="text-emerald" />
  }

  return (
    <div className="space-y-2.5 my-3">
      {/* Bento Daily Life Organizer Strip */}
      <div className="rounded-[20px] border border-line bg-white p-3.5 shadow-sm dark:border-night-line dark:bg-night-2 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-nile dark:text-white">
            <Sparkles size={15} className="text-brand" />
            <span>كمّل يومك</span>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] font-bold">
            {weather && (
              <span className="inline-flex items-center gap-1 rounded-full bg-paper px-2.5 py-0.5 text-nile dark:bg-night dark:text-mint">
                <CloudSun size={12} className="text-brand" />
                {weather.city}: {weather.temp}°C · {weather.label}
              </span>
            )}
            {fx?.rates?.USD && (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-mint-wash px-2 py-0.5 text-brand dark:bg-brand/20 dark:text-mint" dir="ltr">
                <DollarSign size={11} />1 = {fx.rates.USD} EGP
              </span>
            )}
          </div>
        </div>

        {/* Bento 2-Column Smart Widgets */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onNavigate('worship')}
            className="flex min-w-0 flex-col justify-between rounded-2xl border border-line bg-paper p-3 text-right transition hover:border-brand dark:border-night-line dark:bg-night"
          >
            <div className="flex items-center justify-between w-full">
              <span className="rounded-lg bg-mint-wash p-1.5 text-brand dark:bg-brand/20 dark:text-mint"><BookOpen size={14} /></span>
              <span className="whitespace-nowrap text-[10px] font-bold text-brand dark:text-mint" dir="ltr">{mushafPage} / 604</span>
            </div>
            <div className="mt-2">
              <p className="text-xs font-extrabold text-nile dark:text-white">ورد المصحف اليومي</p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">أكمل التلاوة والتفسير أوفلاين</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('transit')}
            className="flex min-w-0 flex-col justify-between rounded-2xl border border-line bg-paper p-3 text-right transition hover:border-brand dark:border-night-line dark:bg-night"
          >
            <div className="flex items-center justify-between w-full">
              <span className="rounded-lg bg-mint-wash p-1.5 text-brand dark:bg-brand/20 dark:text-mint"><Train size={14} /></span>
              <span className="text-[10px] font-bold text-brand dark:text-mint">
                {savedRoutes.length > 0 ? `${savedRoutes.length} محفوظ` : 'مشوارك'}
              </span>
            </div>
            <div className="mt-2">
              <p className="text-xs font-extrabold text-nile dark:text-white">المسار الأسرع والأوفر</p>
              <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                {nearestMetro ? `أقرب محطة: ${nearestMetro.name} (${nearestMetro.dKm} كم)` : savedRoutes[0] ? `${savedRoutes[0].from} ← ${savedRoutes[0].to}` : 'مترو، ترددي BRT، مونوريل، وقطار'}
              </p>
            </div>
          </button>
        </div>


        {/* Quick Action Launcher Strip + Nearest Metro GPS Trigger */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-line pt-2.5 dark:border-night-line">
          <button
            type="button"
            onClick={locateNearestStation}
            className="inline-flex items-center gap-1 rounded-xl bg-paper px-2.5 py-1.5 text-[11px] font-bold text-nile hover:border-brand border border-line dark:border-night-line dark:bg-night dark:text-mint"
          >
            <Train size={12} className="text-brand" />
            <span>{nearestMetro ? `📍 أقرب محطة: ${nearestMetro.name} (${nearestMetro.dKm} كم)` : '📍 تحديد أقرب محطة مترو لموقعي'}</span>
          </button>
          <button
            type="button"
            onClick={() => setQuickModalOpen(v => !v)}
            className="inline-flex items-center gap-1 rounded-xl bg-brand px-3 py-1.5 text-[11px] font-extrabold text-white shadow-sm"
          >
            <Sparkles size={12} />
            <span>⚡ إجراء سريع</span>
          </button>
        </div>

        {quickModalOpen && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 rounded-2xl border border-brand/30 bg-mint-wash/40 p-2.5 dark:bg-night">
            <button type="button" onClick={() => { setQuickModalOpen(false); onNavigate('bills') }} className="rounded-xl bg-white p-2 text-right text-[11px] font-extrabold text-nile shadow-sm dark:bg-night-2 dark:text-white">
              🎤 تسجيل مصروف بالصوت
            </button>
            <button type="button" onClick={() => { setQuickModalOpen(false); onNavigate('family') }} className="rounded-xl bg-white p-2 text-right text-[11px] font-extrabold text-nile shadow-sm dark:bg-night-2 dark:text-white">
              🌡️ تسجيل حرارة / دواء
            </button>
            <button type="button" onClick={() => { setQuickModalOpen(false); onNavigate('vault') }} className="rounded-xl bg-white p-2 text-right text-[11px] font-extrabold text-nile shadow-sm dark:bg-night-2 dark:text-white">
              🔒 حفظ مستند بالخزنة
            </button>
            <button type="button" onClick={() => { setQuickModalOpen(false); onNavigate('transit') }} className="rounded-xl bg-white p-2 text-right text-[11px] font-extrabold text-nile shadow-sm dark:bg-night-2 dark:text-white">
              🚇 حساب مشوار مترو/قطار
            </button>
          </div>
        )}

        {/* Active Alerts (Vault, Meds, Vaccines) */}
        {items.length > 0 && (
          <div className="space-y-1.5 border-t border-line pt-2.5 dark:border-night-line">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
              <span className="flex items-center gap-1"><CalendarClock size={13} className="text-brand" />أولوياتك وتنبيهاتك العائلية والورقية</span>
              <span className="inline-flex items-center gap-1 text-[10px] text-emerald"><ShieldCheck size={11} />محلي على جهازك</span>
            </div>
            {items.map(item => (
              <button
                key={item.id}
                onClick={() => onNavigate(item.target)}
                className={
                  'flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-right transition ' +
                  (item.urgent
                    ? 'border-coral/50 bg-coral/10 dark:border-coral/40 dark:bg-coral/15'
                    : 'border-softgray bg-cream hover:border-emerald/40 dark:border-night-line dark:bg-night')
                }
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="shrink-0">{iconFor(item.type)}</div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-ink dark:text-softgray">{item.title}</p>
                    <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{item.sub}</p>
                  </div>
                </div>
                <ChevronLeft size={15} className="shrink-0 text-slate-400" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
