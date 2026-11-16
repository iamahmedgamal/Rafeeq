import { useEffect, useMemo, useState } from 'react'
import { Award, CheckCircle2, Circle, Plus, Target, Trash2, Trophy } from 'lucide-react'

const KEY = 'rafeeq_life_goals_v1'
const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] } }

const milestones = [
  { count: 1, title: 'أول خطوة', detail: 'أنجزت أول هدف ليك' },
  { count: 3, title: 'ماشي بثبات', detail: 'أنجزت 3 أهداف' },
  { count: 5, title: 'صاحب إنجاز', detail: 'أنجزت 5 أهداف' },
  { count: 10, title: 'خطوات كبيرة', detail: 'أنجزت 10 أهداف' }
]

export default function Goals() {
  const [items, setItems] = useState(read)
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('شخصي')
  const [due, setDue] = useState('')
  const [filter, setFilter] = useState('all')
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(items)) } catch {} }, [items])

  const done = items.filter(x => x.done).length
  const active = items.length - done
  const progress = items.length ? Math.round(done / items.length * 100) : 0
  const earned = milestones.filter(x => done >= x.count)
  const visible = useMemo(() => items.filter(x => filter === 'all' || (filter === 'done' ? x.done : !x.done)), [items, filter])

  const add = e => {
    e.preventDefault()
    if (!title.trim()) return
    setItems(prev => [{ id: `goal_${Date.now()}`, title: title.trim(), category, due, done: false, createdAt: Date.now() }, ...prev])
    setTitle(''); setDue('')
  }
  const toggle = id => setItems(prev => prev.map(x => x.id === id ? { ...x, done: !x.done, completedAt: !x.done ? Date.now() : null } : x))
  const remove = id => setItems(prev => prev.filter(x => x.id !== id))

  return <section className="space-y-4" dir="rtl">
    <header className="rounded-[28px] bg-[#123F46] p-5 text-white shadow-sm">
      <div className="flex items-center gap-2 text-[#BDE5D9]"><Target size={19}/><span className="text-xs font-bold">رحلتك خطوة بخطوة</span></div>
      <h2 className="mt-2 text-xl font-bold">أهدافك وإنجازاتك</h2>
      <p className="mt-1 text-xs leading-6 text-white/75">حوّل اللي في بالك لخطوات صغيرة تقدر تتابعها وتحتفل بإنجازها.</p>
      <div className="mt-5 flex items-end justify-between gap-4">
        <div><p className="text-3xl font-bold tabular-nums">{done}<span className="text-base text-white/60"> / {items.length}</span></p><p className="mt-1 text-[11px] text-white/70">هدف تم إنجازه</p></div>
        <div className="text-left"><p className="text-2xl font-bold tabular-nums">{progress}%</p><p className="text-[11px] text-white/70">نسبة التقدم</p></div>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-[#BDE5D9] transition-all" style={{ width: `${progress}%` }}/></div>
      <p className="mt-2 text-[11px] text-white/65">{active ? `فاضلك ${active} ${active === 1 ? 'هدف' : 'أهداف'} على قائمتك` : items.length ? 'كل أهدافك الحالية خلصت — برافو عليك' : 'ابدأ بإضافة أول هدف ليك'}</p>
    </header>

    <form onSubmit={add} className="space-y-3 rounded-3xl border border-[#E9EEE9] bg-white p-4 shadow-sm dark:border-[#1E4D54] dark:bg-[#111C21]">
      <h3 className="flex items-center gap-2 text-sm font-bold"><Plus size={17} className="text-[#168B78]"/>ضيف هدف جديد</h3>
      <input value={title} onChange={e => setTitle(e.target.value)} placeholder="مثلاً: أخلص ورق تجديد الرخصة" maxLength={100} className="w-full rounded-xl border border-[#DDE5E0] bg-[#F7F8F4] px-3 py-3 text-sm outline-none focus:border-[#168B78] dark:border-[#1E4D54] dark:bg-[#0B1215]"/>
      <div className="grid grid-cols-2 gap-2">
        <select value={category} onChange={e => setCategory(e.target.value)} className="min-w-0 rounded-xl border border-[#DDE5E0] bg-[#F7F8F4] px-2 py-2.5 text-xs dark:border-[#1E4D54] dark:bg-[#0B1215]"><option>شخصي</option><option>الأسرة</option><option>المستندات</option><option>التعليم</option><option>الشغل</option><option>الصحة</option></select>
        <input type="date" value={due} onChange={e => setDue(e.target.value)} className="min-w-0 rounded-xl border border-[#DDE5E0] bg-[#F7F8F4] px-2 py-2.5 text-xs dark:border-[#1E4D54] dark:bg-[#0B1215]" aria-label="الموعد المستهدف"/>
      </div>
      <button type="submit" disabled={!title.trim()} className="w-full rounded-xl bg-[#168B78] px-4 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">إضافة الهدف</button>
    </form>

    <div className="rounded-3xl border border-[#E9EEE9] bg-white p-4 shadow-sm dark:border-[#1E4D54] dark:bg-[#111C21]">
      <div className="mb-3 flex items-center justify-between gap-2"><h3 className="text-sm font-bold">قائمة أهدافك</h3><div className="flex rounded-xl bg-[#F7F8F4] p-1 text-[11px] dark:bg-[#0B1215]">{[['all','الكل'],['active','لسه'],['done','اتعملت']].map(([k,l])=><button key={k} onClick={() => setFilter(k)} className={'rounded-lg px-2.5 py-1.5 font-semibold '+(filter === k ? 'bg-white text-[#123F46] shadow-sm dark:bg-[#111C21] dark:text-[#BDE5D9]' : 'text-slate-500')}>{l}</button>)}</div></div>
      {visible.length ? <div className="space-y-2">{visible.map(x => <div key={x.id} className="flex items-center gap-2 rounded-2xl border border-[#E9EEE9] p-3 dark:border-[#1E4D54]">
        <button onClick={() => toggle(x.id)} aria-label={x.done ? 'إلغاء الإنجاز' : 'تحديد كمنجز'} className="shrink-0 text-[#168B78]">{x.done ? <CheckCircle2 size={21}/> : <Circle size={21}/>}</button>
        <div className="min-w-0 flex-1"><p className={'text-xs font-bold '+(x.done ? 'text-slate-400 line-through' : '')}>{x.title}</p><p className="mt-1 text-[10px] text-slate-500">{x.category}{x.due ? ` · الموعد ${x.due}` : ''}</p></div>
        <button onClick={() => remove(x.id)} aria-label="حذف الهدف" className="shrink-0 rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 size={15}/></button>
      </div>)}</div> : <div className="rounded-2xl bg-[#F7F8F4] px-4 py-8 text-center dark:bg-[#0B1215]"><Target size={25} className="mx-auto text-[#168B78]"/><p className="mt-2 text-xs font-bold">{items.length ? 'مفيش أهداف في الفلتر ده' : 'لسه مفيش أهداف'}</p><p className="mt-1 text-[11px] text-slate-500">ابدأ بهدف صغير، وكل خطوة هتفرق.</p></div>}
    </div>

    <div className="rounded-3xl border border-[#E9EEE9] bg-white p-4 shadow-sm dark:border-[#1E4D54] dark:bg-[#111C21]">
      <h3 className="mb-3 flex items-center gap-2 text-sm font-bold"><Trophy size={17} className="text-[#B18A43]"/>إنجازاتك</h3>
      <div className="grid grid-cols-2 gap-2">{milestones.map(m => { const unlocked = done >= m.count; return <div key={m.count} className={'rounded-2xl border p-3 '+(unlocked ? 'border-[#B18A43]/40 bg-[#B18A43]/10' : 'border-[#E9EEE9] bg-[#F7F8F4] opacity-65 dark:border-[#1E4D54] dark:bg-[#0B1215]')}><div className="flex items-center justify-between"><Award size={18} className={unlocked ? 'text-[#B18A43]' : 'text-slate-400'}/><span className="text-[10px] font-bold tabular-nums">{Math.min(done,m.count)}/{m.count}</span></div><p className="mt-2 text-xs font-bold">{m.title}</p><p className="mt-1 text-[10px] leading-5 text-slate-500">{m.detail}</p></div>})}</div>
      <p className="mt-3 text-[10px] text-slate-500">البيانات دي محفوظة على جهازك فقط، ومش بتظهر في لوحة الإدارة.</p>
    </div>
  </section>
}
