import { useEffect, useMemo, useState } from 'react'
import { CalendarClock, FileWarning, Pill, Syringe, ChevronLeft } from 'lucide-react'
import { FAMILY_VACCINES } from '../data/family'

function readJson(key, fb) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fb
  } catch {
    return fb
  }
}

async function readVaultSummaries() {
  if (!('indexedDB' in window)) return []
  return new Promise(resolve => {
    try {
      const req = indexedDB.open('rafeeq_vault_db', 1)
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
  useEffect(() => { let live = true; readVaultSummaries().then(rows => { if (live) setVaultDocs(rows) }); return () => { live = false } }, [])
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
    const activeMeds = Array.isArray(meds) ? meds.filter(m => (m.taken || 0) < (m.total || 0)) : []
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

  if (items.length === 0) return null

  const iconFor = type => {
    if (type === 'vault') return <FileWarning size={16} className="text-gold" />
    if (type === 'med') return <Pill size={16} className="text-coral" />
    return <Syringe size={16} className="text-emerald" />
  }

  return (
    <div className="rounded-2xl border border-softgray bg-white p-3.5 shadow-sm dark:border-[#1E4D54] dark:bg-[#111C21]">
      <div className="mb-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-bold text-ink dark:text-softgray">
          <CalendarClock size={16} className="text-emerald" />
          <span>أولوياتك وتنبيهاتك</span>
        </div>
        <span className="rounded-full bg-mint/50 px-2 py-0.5 text-[10px] font-bold text-navy dark:bg-emerald/20 dark:text-mint">
          محلي على جهازك
        </span>
      </div>
      <div className="space-y-2">
        {items.map(item => (
          <button
            key={item.id}
            onClick={() => onNavigate(item.target)}
            className={
              'flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-right transition ' +
              (item.urgent
                ? 'border-coral/50 bg-coral/10 dark:border-coral/40 dark:bg-coral/15'
                : 'border-softgray bg-cream hover:border-emerald/40 dark:border-[#1E4D54] dark:bg-[#0B1215]')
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
    </div>
  )
}
