import { useMemo } from 'react'
import { CalendarClock, FileWarning, Pill, Syringe, ChevronLeft } from 'lucide-react'
import { VACCINES } from '../data/family'

function readJson(key, fb) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fb
  } catch {
    return fb
  }
}

export default function LifeTimeline({ onNavigate }) {
  const items = useMemo(() => {
    const list = []
    const now = Date.now()

    // 1. Vault expiring documents (within 60 days)
    const vaultDocs = readJson('rafeeq_vault_items', [])
    vaultDocs.forEach(d => {
      if (!d.expiry) return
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

    // 2. Active family medications (count only — no sensitive drug names exposed on Home)
    const meds = readJson('rafeeq_meds', [])
    const activeMeds = meds.filter(m => (m.taken || 0) < (m.total || 0))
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
    const members = readJson('rafeeq_family', [])
    const vacsDone = readJson('rafeeq_vacs', {})
    const children = members.filter(m => m.rel === 'طفل' && m.birth)
    if (children.length > 0) {
      const child = children[0]
      const doneSet = vacsDone[child.id] || {}
      const pendingMoh = VACCINES.filter(v => v.moh && !doneSet[v.id])
      if (pendingMoh.length > 0) {
        list.push({
          id: 'vac-next-' + child.id,
          type: 'vac',
          title: `تطعيم قادم (${pendingMoh[0].age}): ${pendingMoh[0].name}`,
          sub: `${child.name} · تطعيم وزارة الصحة`,
          urgent: false,
          target: 'family'
        })
      }
    }

    return list.slice(0, 4)
  }, [])

  if (items.length === 0) return null

  const iconFor = type => {
    if (type === 'vault') return <FileWarning size={16} className="text-gold" />
    if (type === 'med') return <Pill size={16} className="text-coral" />
    return <Syringe size={16} className="text-emerald" />
  }

  return (
    <div className="rounded-2xl border border-softgray bg-white p-3.5 shadow-sm dark:border-[#1E4D54] dark:bg-[#103238]">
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
                : 'border-softgray bg-cream hover:border-emerald/40 dark:border-[#1E4D54] dark:bg-[#0B2529]')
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
