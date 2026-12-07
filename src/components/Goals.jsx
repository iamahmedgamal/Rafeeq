import { useEffect, useMemo, useState } from 'react'
import { Award, CheckCircle2, Circle, Plus, Target, Trash2, Trophy } from 'lucide-react'
import DateInput from './ui/DateInput.jsx'
import { dmy } from '../utils/dateFormat'
import { usePublishedConfig } from '../utils/publishedConfig'
import { normalizeAppContent } from '../utils/appContent'
import { uiTextMap } from '../utils/uiText'

const KEY = 'rafeeq_life_goals_v1'
const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] } }

const milestones = [
  { count: 1, title: 'أول خطوة', detail: 'أنجزت أول هدف ليك' },
  { count: 3, title: 'ماشي بثبات', detail: 'أنجزت 3 أهداف' },
  { count: 5, title: 'صاحب إنجاز', detail: 'أنجزت 5 أهداف' },
  { count: 10, title: 'خطوات كبيرة', detail: 'أنجزت 10 أهداف' }
]

export default function Goals() {
  const tx = uiTextMap(usePublishedConfig('appContent', normalizeAppContent))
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
    <header className="rounded-[28px] bg-nile p-5 text-white shadow-sm">
      <div className="flex items-center gap-2 text-mint"><Target size={19}/><span className="text-xs font-bold">{tx('goals-kicker')}</span></div>
      <h2 className="mt-2 text-xl font-bold">{tx('goals-title')}</h2>
      <p className="mt-1 text-xs leading-6 text-white/75">{tx('goals-subtitle')}</p>
      {items.length ? <>
        <div className="mt-5 flex items-end justify-between gap-4">
          <div><p className="text-3xl font-bold tabular-nums">{done}<span className="text-base text-white/60"> / {items.length}</span></p><p className="mt-1 text-xs text-white/70">{tx('goals-done-label')}</p></div>
          <div className="text-left"><p className="text-2xl font-bold tabular-nums">{progress}%</p><p className="text-xs text-white/70">{tx('goals-progress-label')}</p></div>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-mint transition-all" style={{ width: `${progress}%` }}/></div>
        <p className="mt-2 text-xs text-white/65">{active ? `فاضلك ${active} ${active === 1 ? 'هدف' : 'أهداف'} على قائمتك` : tx('goals-all-done')}</p>
      </> : <p className="mt-4 text-xs leading-6 text-white/80">لسه ما حددتش أهداف. ابدأ بهدف واحد صغير تحت، وكل خطوة هتفرق.</p>}
    </header>

    <form onSubmit={add} className="space-y-3 rounded-3xl border border-line bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2">
      <h3 className="flex items-center gap-2 text-sm font-bold"><Plus size={17} className="text-brand"/>{tx('goals-add-title')}</h3>
  // The empty-state button in this file finds this input by matching the start of the placeholder below,
  // so the placeholder is a selector anchor rather than copy. It stays in code: a dashboard edit here
  // would change what the button looks for and the button would quietly stop focusing the field.
      <input value={title} onChange={e => setTitle(e.target.value)} placeholder="مثلاً: أخلص ورق تجديد الرخصة" maxLength={100} className="w-full rounded-xl border border-[#DDE5E0] bg-paper px-3 py-3 text-sm outline-none focus:border-brand dark:border-night-line dark:bg-night"/>
      <div className="grid grid-cols-2 gap-2">
        // These six strings are not labels. The chosen option's text is the value stored on every goal,
        // so a dashboard edit would rewrite the stored key of each new goal and orphan the ones already saved.
        // They stay in code, and this picker stays the only place those values are written.
        <select value={category} onChange={e => setCategory(e.target.value)} className="min-w-0 rounded-xl border border-[#DDE5E0] bg-paper px-2 py-2.5 text-xs dark:border-night-line dark:bg-night"><option>شخصي</option><option>الأسرة</option><option>المستندات</option><option>التعليم</option><option>الشغل</option><option>الصحة</option></select>
        <DateInput  value={due} onChange={e => setDue(e.target.value)} className="min-w-0 rounded-xl border border-[#DDE5E0] bg-paper px-2 py-2.5 text-xs dark:border-night-line dark:bg-night" aria-label={tx('goals-due-label')}/>
      </div>
      <button type="submit" disabled={!title.trim()} className="w-full rounded-xl bg-brand px-4 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">{tx('goals-add-button')}</button>
    </form>

    <div className="rounded-3xl border border-line bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2">
      <div className="mb-3 flex items-center justify-between gap-2"><h3 className="text-sm font-bold">{tx('goals-list-title')}</h3><div className="flex rounded-xl bg-paper p-1 text-xs dark:bg-night">{[['all',tx('goals-filter-all')],['active',tx('goals-filter-active')],['done',tx('goals-filter-done')]].map(([k,l])=><button key={k} onClick={() => setFilter(k)} className={'rounded-lg px-2.5 py-1.5 font-semibold '+(filter === k ? 'bg-white text-nile shadow-sm dark:bg-night-2 dark:text-mint' : 'text-slate-500')}>{l}</button>)}</div></div>
      {visible.length ? <div className="space-y-2">{visible.map(x => <div key={x.id} className="flex items-center gap-2 rounded-2xl border border-line p-3 dark:border-night-line">
        <button onClick={() => toggle(x.id)} aria-label={x.done ? tx('goals-mark-undone') : tx('goals-mark-done')} className="shrink-0 text-brand">{x.done ? <CheckCircle2 size={21}/> : <Circle size={21}/>}</button>
        <div className="min-w-0 flex-1"><p className={'text-xs font-bold '+(x.done ? 'text-slate-400 line-through' : '')}>{x.title}</p><p className="mt-1 text-xs text-slate-500">{x.category}{x.due ? ` · الموعد ${dmy(x.due)}` : ''}</p></div>
        <button onClick={() => remove(x.id)} aria-label={tx('goals-delete')} className="shrink-0 rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 size={15}/></button>
      </div>)}</div> : <div className="rounded-2xl bg-paper px-4 py-8 text-center dark:bg-night"><Target size={25} className="mx-auto text-brand"/><p className="mt-2 text-xs font-bold">{items.length ? tx('goals-empty-filter') : tx('goals-empty-none')}</p><p className="mt-1 text-xs text-slate-500">{tx('goals-empty-hint')}</p>{!items.length&&<button type="button" onClick={()=>document.querySelector('[placeholder^="مثلاً: أخلص ورق"]')?.focus()} className="mt-3 min-h-11 rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white">اكتب أول هدف</button>}</div>}
    </div>

    <div className="rounded-3xl border border-line bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2">
      <h3 className="mb-3 flex items-center gap-2 text-sm font-bold"><Trophy size={17} className="text-brass-deep"/>{tx('goals-achievements')}</h3>
      <div className="grid grid-cols-2 gap-2">{milestones.map(m => { const unlocked = done >= m.count; return <div key={m.count} className={'rounded-2xl border p-3 '+(unlocked ? 'border-brass-deep/40 bg-brass-deep/10' : 'border-line bg-paper opacity-65 dark:border-night-line dark:bg-night')}><div className="flex items-center justify-between"><Award size={18} className={unlocked ? 'text-brass-deep' : 'text-slate-400'}/><span className="text-xs font-bold tabular-nums">{Math.min(done,m.count)}/{m.count}</span></div><p className="mt-2 text-xs font-bold">{m.title}</p><p className="mt-1 text-xs leading-5 text-slate-500">{m.detail}</p></div>})}</div>
      <p className="mt-3 text-xs text-slate-500">البيانات دي محفوظة على جهازك فقط، ومش بتظهر في لوحة الإدارة.</p>
    </div>
  </section>
}
