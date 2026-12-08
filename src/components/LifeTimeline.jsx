import { vaultTransaction, VAULT_DOCUMENTS } from '../utils/vaultStorage'
import { isVerifiedVaccine } from '../utils/familyDates'
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { BookOpen, CalendarClock, ChevronLeft, FileWarning, Pill, Sparkles, Syringe, Train, X, Mic, Lock } from 'lucide-react'
import { FAMILY_VACCINES } from '../data/family'
import { arabicCount, DAY_COUNT, SCHEDULE_COUNT } from '../utils/arabicCount'
import { METRO_STATIONS } from '../data/transit'
import { getCurrentCoords } from '../utils/location'
import { useModal } from '../utils/useModal'
import { mergeFamilyVaccineOverrides, mergeMetroStationOverrides, normalizeAppContent } from '../utils/appContent'
import { usePublishedConfig } from '../utils/publishedConfig'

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
  return vaultTransaction(VAULT_DOCUMENTS, 'readonly', store=>store.getAll()).catch(()=>[])
}

export default function LifeTimeline({ onNavigate, disabledSections=[] }) {
  const [vaultDocs, setVaultDocs] = useState([])
  const [nearestMetro, setNearestMetro] = useState(null)
  const [locBusy, setLocBusy] = useState(false)
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState(() => readJson('rfq_quick_bubble_pos', { x: 16, y: 144 }))
  const dragRef = useRef({ active: false, moved: false, startX: 0, startY: 0, origX: 16, origY: 144 })
  // The quick list reads the same merged values the family and transit screens do, so a corrected vaccine name or a
  // moved station reaches it too. Importing the compiled data here was why it could disagree with them.
  const content = usePublishedConfig('appContent', normalizeAppContent)
  const vaccines = useMemo(() => mergeFamilyVaccineOverrides(FAMILY_VACCINES, content?.items), [content])
  const metroCoords = useMemo(() => Object.fromEntries(mergeMetroStationOverrides(METRO_STATIONS, content?.items).map(st => [st.name, [st.lat, st.lng]])), [content])
  const hasActions = ['worship','bills','family','vault','transit'].some(id => !disabledSections.includes(id))
  const visible = open && hasActions
  const panelRef = useModal(visible, () => setOpen(false))
  useEffect(() => {
    if (hasActions) return
    setOpen(false)
    dragRef.current.active = false
  }, [hasActions])

  const vaultEnabled=!disabledSections.includes('vault')
  useEffect(() => {
    if(!vaultEnabled)return
    let live = true
    readVaultSummaries().then(rows => { if (live) setVaultDocs(rows) })
    return () => { live = false }
  }, [vaultEnabled])

  const locateNearestStation = async () => {
    if (locBusy) return
    setLocBusy(true)
    try {
      const posRes = await getCurrentCoords()
      if (!posRes?.lat || !posRes?.lng) return
      let best = null
      for (const [name, coords] of Object.entries(metroCoords)) {
        const [lat, lng] = coords
        const dKm = Math.hypot((lat - posRes.lat) * 111, (lng - posRes.lng) * 96)
        if (!best || dKm < best.dKm) best = { name, dKm: Math.round(dKm * 10) / 10 }
      }
      if (best) setNearestMetro(best)
    } catch {} finally {
      setLocBusy(false)
    }
  }

  const mushafPage = useMemo(() => {
    const p = Number(readJson('rafeeq_last_mushaf_page', 1))
    return Number.isFinite(p) && p >= 1 && p <= 604 ? p : 1
  }, [])

  const unfilteredItems = useMemo(() => {
    const list = []
    const now = Date.now()
    if (Array.isArray(vaultDocs)) {
      vaultDocs.forEach(d => {
        if (!d?.expiry) return
        const days = Math.ceil((new Date(d.expiry).getTime() - now) / 86400000)
        if (days <= 60) {
          list.push({
            id: 'vault-' + d.id,
            type: 'vault',
            title: d.title || 'مستند في الخزنة',
            sub: days < 0 ? 'منتهي الصلاحية — يُنصح بالتجديد' : `متبقي ${arabicCount(days, DAY_COUNT, { dropDigitForOneTwo: true })} على الانتهاء`,
            urgent: days <= 14,
            target: 'vault'
          })
        }
      })
    }
    const meds = readJson('rfq_fam_meds', [])
    const activeMeds = Array.isArray(meds) ? meds.filter(m => m.ongoing || (m.taken || 0) < (m.total || 0)) : []
    if (activeMeds.length > 0) {
      list.push({
        id: 'meds-active',
        type: 'med',
        title: arabicCount(activeMeds.length, SCHEDULE_COUNT, { dropDigitForOneTwo: true }),
        sub: 'متابعة الجرعات والمواعيد',
        urgent: false,
        target: 'family'
      })
    }
    const members = readJson('rfq_fam_members', [])
    const children = Array.isArray(members) ? members.filter(m => m.relation === 'طفل' && m.birthDate) : []
    if (children.length > 0) {
      const child = children[0]
      const doneArr = Array.isArray(child.vaccines) ? child.vaccines : []
      for (const st of vaccines) {
        const pending = (st.mandatory || []).filter(v => !v.supplement && isVerifiedVaccine(v)).find(v => !doneArr.includes(v.id))
        if (pending) {
          list.push({
            id: 'vac-next-' + child.id,
            type: 'vac',
            title: `تطعيم ${st.label}: ${pending.name}`,
            sub: child.name,
            urgent: false,
            target: 'family'
          })
          break
        }
      }
    }
    return list
  }, [vaultDocs, vaccines])

  const onPointerDown = e => {
    const pt = e.touches ? e.touches[0] : e
    dragRef.current = { active: true, moved: false, startX: pt.clientX, startY: pt.clientY, origX: pos.x, origY: pos.y }
  }
  const onPointerMove = e => {
    if (!dragRef.current.active) return
    const pt = e.touches ? e.touches[0] : e
    const dx = pt.clientX - dragRef.current.startX
    const dy = pt.clientY - dragRef.current.startY
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) dragRef.current.moved = true
    const maxX = Math.max(16, (typeof window !== 'undefined' ? window.innerWidth : 380) - 68)
    const maxY = Math.max(120, (typeof window !== 'undefined' ? window.innerHeight : 760) - 96)
    const nx = Math.min(maxX, Math.max(12, dragRef.current.origX + dx))
    const ny = Math.min(maxY, Math.max(88, dragRef.current.origY - dy))
    setPos({ x: nx, y: ny })
  }
  const onPointerUp = () => {
    if (!dragRef.current.active) return
    dragRef.current.active = false
    try { localStorage.setItem('rfq_quick_bubble_pos', JSON.stringify(pos)) } catch {}
    if (!dragRef.current.moved) setOpen(true)
  }

  const iconFor = type => {
    if (type === 'vault') return <FileWarning size={15} className="text-amber-600" />
    if (type === 'med') return <Pill size={15} className="text-rose-500" />
    return <Syringe size={15} className="text-brand" />
  }

  const enabled=id=>!disabledSections.includes(id)
  const items=unfilteredItems.filter(item=>enabled(item.target)).slice(0,3)

  const go = target => { setOpen(false); onNavigate(target) }

  if (!hasActions) return null
  return (
    <>
      <button
        type="button"
        onMouseDown={onPointerDown}
        onMouseMove={onPointerMove}
        onMouseUp={onPointerUp}
        onTouchStart={onPointerDown}
        onTouchMove={onPointerMove}
        onTouchEnd={onPointerUp}
        aria-label="إجراءات سريعة"
        title="إجراءات سريعة (اسحب للتحريك)"
        style={{ left: pos.x, bottom: pos.y, touchAction: 'none' }}
        className="fixed z-40 grid h-[52px] w-[52px] place-items-center rounded-full border-2 border-white/80 bg-brand text-white shadow-xl transition-transform active:scale-95 dark:border-night-line"
      >
        <Sparkles size={20} />
        {items.length > 0 && (
          <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-[16px] place-items-center rounded-full bg-amber-500 px-1 text-xs font-extrabold text-nile ring-2 ring-white dark:ring-night">
            {items.length}
          </span>
        )}
      </button>

      {visible && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[75] flex items-end justify-center bg-night/45 backdrop-blur-[2px] p-3 sm:items-center" onClick={() => setOpen(false)} role="dialog" aria-modal="true" aria-label="إجراءات سريعة">
          <div ref={panelRef} tabIndex={-1} dir="rtl" onClick={e => e.stopPropagation()} className="rf-sheet-up rf-dialog-panel w-full max-w-md space-y-3 rounded-[26px] border border-line bg-white p-4 shadow-2xl dark:border-night-line dark:bg-night-2">
            <div className="mx-auto h-1 w-10 rounded-full bg-slate-200 dark:bg-night-line" />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-mint-wash text-brand dark:bg-brand/20"><Sparkles size={16} /></span>
                <div>
                  <h3 className="text-sm font-extrabold text-nile dark:text-white">إجراءات سريعة</h3>
                  <p className="text-xs text-slate-500">اختصاراتك اليومية في ضغطة واحدة</p>
                </div>
              </div>
              <button type="button" onClick={() => setOpen(false)} className="rf-icon-btn" aria-label="إغلاق"><X size={17} /></button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {enabled('worship')&&<button type="button" onClick={() => go('worship')} className="flex items-center gap-2.5 rounded-2xl border border-line bg-paper p-3 text-right transition hover:border-brand dark:border-night-line dark:bg-night">
                <BookOpen size={17} className="shrink-0 text-brand" />
                <div className="min-w-0">
                  <p className="truncate text-xs font-extrabold text-nile dark:text-white">ورد المصحف</p>
                  <p className="text-xs font-bold text-brand" dir="ltr">ص {mushafPage} / 604</p>
                </div>
              </button>}
              {enabled('bills')&&<button type="button" onClick={() => go('bills')} className="flex items-center gap-2.5 rounded-2xl border border-line bg-paper p-3 text-right transition hover:border-brand dark:border-night-line dark:bg-night">
                <Mic size={18} aria-hidden="true"/>
                <div className="min-w-0">
                  <p className="truncate text-xs font-extrabold text-nile dark:text-white">مصروف بالصوت</p>
                  <p className="text-xs text-slate-500">سجّل مصاريفك</p>
                </div>
              </button>}
              {enabled('family')&&<button type="button" onClick={() => go('family')} className="flex items-center gap-2.5 rounded-2xl border border-line bg-paper p-3 text-right transition hover:border-brand dark:border-night-line dark:bg-night">
                <Pill size={18} aria-hidden="true"/>
                <div className="min-w-0">
                  <p className="truncate text-xs font-extrabold text-nile dark:text-white">حرارة / دواء</p>
                  <p className="text-xs text-slate-500">ملف الأسرة</p>
                </div>
              </button>}
              {enabled('vault')&&<button type="button" onClick={() => go('vault')} className="flex items-center gap-2.5 rounded-2xl border border-line bg-paper p-3 text-right transition hover:border-brand dark:border-night-line dark:bg-night">
                <Lock size={18} aria-hidden="true"/>
                <div className="min-w-0">
                  <p className="truncate text-xs font-extrabold text-nile dark:text-white">حفظ مستند</p>
                  <p className="text-xs text-slate-500">الخزنة المشفّرة</p>
                </div>
              </button>}
            </div>

            {enabled('transit')&&<button
              type="button"
              onClick={locateNearestStation}
              className="flex w-full items-center justify-between gap-2 rounded-2xl border border-line bg-paper px-3.5 py-2.5 text-xs font-bold text-nile hover:border-brand dark:border-night-line dark:bg-night dark:text-mint"
            >
              <span className="flex items-center gap-2">
                <Train size={15} className="text-brand" />
                <span>{locBusy ? 'جاري تحديد أقرب محطة...' : nearestMetro ? `أقرب محطة: ${nearestMetro.name} (${nearestMetro.dKm} كم، إحداثيات المحطات تقريبية غير مؤكدة)` : 'تحديد أقرب محطة مترو لموقعي'}</span>
              </span>
              <ChevronLeft size={15} className="text-slate-400" />
            </button>}

            {items.length > 0 && (
              <div className="space-y-1.5 border-t border-line pt-2.5 dark:border-night-line">
                <p className="flex items-center gap-1 text-xs font-bold text-slate-500">
                  <CalendarClock size={13} className="text-brand" />
                  <span>تنبيهاتك القادمة</span>
                </p>
                {items.map(item => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => go(item.target)}
                    className="flex w-full items-center justify-between gap-2 rounded-xl border border-line bg-paper px-3 py-2 text-right dark:border-night-line dark:bg-night"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      {iconFor(item.type)}
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-nile dark:text-white">{item.title}</p>
                        <p className="truncate text-xs text-slate-500">{item.sub}</p>
                      </div>
                    </div>
                    <ChevronLeft size={14} className="shrink-0 text-slate-400" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>,
        document.body
      )}
    </>
  )
}
