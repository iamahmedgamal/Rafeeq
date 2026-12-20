import { useMemo, useRef, useState } from 'react'
import { Award, CheckCircle2, Circle, Plus, Target, Trash2, Trophy } from 'lucide-react'
import DateInput from './ui/DateInput.jsx'
import { arDate } from '../utils/dateFormat'
import { usePublishedConfig } from '../utils/publishedConfig'
import { normalizeAppContent } from '../utils/appContent'
import { uiTextMap, UI_TEXT } from '../utils/uiText'
import { expensesText, et } from '../utils/expensesI18n.js'
import { fmtDay } from '../utils/expensesStore.js'

import { loadGoals, saveGoals, deleteGoal } from '../utils/goalsStore.js'

const milestones = [
  { count: 1, title: 'أول خطوة', detail: 'أنجزت أول هدف ليك' },
  { count: 3, title: 'ماشي بثبات', detail: 'أنجزت 3 أهداف' },
  { count: 5, title: 'صاحب إنجاز', detail: 'أنجزت 5 أهداف' },
  { count: 10, title: 'خطوات كبيرة', detail: 'أنجزت 10 أهداف' }
]

export default function Goals({ lang = 'ar' }) {
  const en = lang === 'en'
  const tx = uiTextMap(usePublishedConfig('appContent', normalizeAppContent))
  // Dashboard overrides stay in Arabic only, so English comes from the shipped dictionary.
  const t = k => (en ? expensesText('en', UI_TEXT[k] || k) : tx(k))
  const [items, setItems] = useState(() => loadGoals())
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('شخصي')
  const [due, setDue] = useState('')
  const [filter, setFilter] = useState('all')
  const latest = useRef(items)
  const [saveFailed, setSaveFailed] = useState(false)
  // A completed action is persisted before updating the rendered state; an effect
  // after the render can be skipped when the user closes the page immediately.
  const persist = next => {
    if (!saveGoals(next)) { setSaveFailed(true); return false }
    latest.current = next
    setItems(next)
    setSaveFailed(false)
    return true
  }

  const done = items.filter(x => x.done).length
  const active = items.length - done
  const progress = items.length ? Math.round(done / items.length * 100) : 0
  const earned = milestones.filter(x => done >= x.count)
  const visible = useMemo(() => items.filter(x => filter === 'all' || (filter === 'done' ? x.done : !x.done)), [items, filter])

  const add = e => {
    e.preventDefault()
    if (!title.trim()) return
    if (persist([{ id: `goal_${Date.now()}`, title: title.trim(), category, due, done: false, createdAt: Date.now() }, ...latest.current])) { setTitle(''); setDue('') }
  }
  const toggle = id => persist(latest.current.map(x => x.id === id ? { ...x, done: !x.done, completedAt: !x.done ? Date.now() : null } : x))
  // Tombstone first, so a stale copy from another device cannot resurrect it.
  const remove = id => persist(deleteGoal(latest.current, id))

  return <section className="space-y-4" dir={en?'ltr':'rtl'}>
    <header className="rounded-[28px] bg-nile p-5 text-white shadow-sm">
      <div className="flex items-center gap-2 text-mint"><Target size={19}/><span className="text-xs font-bold">{t('goals-kicker')}</span></div>
      <h2 className="mt-2 text-xl font-bold">{t('goals-title')}</h2>
      <p className="mt-1 text-xs leading-6 text-white/75">{t('goals-subtitle')}</p>
      {items.length > 0 && <>
        <div className="mt-5 flex items-end justify-between gap-4">
          <div><p className="text-3xl font-bold tabular-nums">{done}<span className="text-base text-white/60"> / {items.length}</span></p><p className="mt-1 text-xs text-white/70">{t('goals-done-label')}</p></div>
          <div className="text-end"><p className="text-2xl font-bold tabular-nums">{progress}%</p><p className="text-xs text-white/70">{t('goals-progress-label')}</p></div>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-mint transition-all" style={{ width: `${progress}%` }}/></div>
        <p className="mt-2 text-xs text-white/65">{active ? et(active === 1 ? 'فاضلك {active} هدف على قائمتك' : 'فاضلك {active} أهداف على قائمتك', { active }) : t('goals-all-done')}</p>
      </>}
    </header>

    {saveFailed && <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">{en ? 'Could not save. Try again.' : 'الحفظ ما تمش. جرّب تاني.'}</p>}
    <form onSubmit={add} className="space-y-3 rounded-3xl border border-line bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2">
      <h3 className="flex items-center gap-2 text-sm font-bold"><Plus size={17} className="text-brand"/>{t('goals-add-title')}</h3>
      {/* The form's own button is the one action here; the empty state below does not repeat it. */}
      <input value={title} onChange={e => setTitle(e.target.value)} placeholder={et('مثلاً: أخلص ورق تجديد الرخصة')} maxLength={100} className="w-full rounded-xl border border-[#DDE5E0] bg-paper px-3 py-3 text-sm outline-none focus:border-brand dark:border-night-line dark:bg-night"/>
      <div className="grid grid-cols-2 gap-2">
        {/* These option strings are stored as each goal's category, so keep their values stable. */}
        <select value={category} onChange={e => setCategory(e.target.value)} className="min-w-0 rounded-xl border border-[#DDE5E0] bg-paper px-2 py-2.5 text-xs dark:border-night-line dark:bg-night">{['شخصي','الأسرة','المستندات','التعليم','الشغل','الصحة'].map(c=><option key={c} value={c}>{et(c)}</option>)}</select>
        <DateInput  value={due} onChange={e => setDue(e.target.value)} className="min-w-0 rounded-xl border border-[#DDE5E0] bg-paper px-2 py-2.5 text-xs dark:border-night-line dark:bg-night" aria-label={t('goals-due-label')}/>
      </div>
      <button type="submit" disabled={!title.trim()} className="w-full rounded-xl bg-brand px-4 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-night-line dark:disabled:text-slate-400">{t('goals-add-button')}</button>
    </form>

    <div className="rounded-3xl border border-line bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2">
      <div className="mb-3 flex items-center justify-between gap-2"><h3 className="text-sm font-bold">{t('goals-list-title')}</h3><div className="flex rounded-xl bg-paper p-1 text-xs dark:bg-night">{[['all',t('goals-filter-all')],['active',t('goals-filter-active')],['done',t('goals-filter-done')]].map(([k,l])=><button key={k} onClick={() => setFilter(k)} className={'rounded-lg px-2.5 py-1.5 font-semibold '+(filter === k ? 'bg-white text-nile shadow-sm dark:bg-night-2 dark:text-mint' : 'text-slate-500')}>{l}</button>)}</div></div>
      {visible.length ? <div className="space-y-2">{visible.map(x => <div key={x.id} className="flex items-center gap-2 rounded-2xl border border-line p-3 dark:border-night-line">
        <button onClick={() => toggle(x.id)} aria-label={x.done ? t('goals-mark-undone') : t('goals-mark-done')} className="shrink-0 text-brand">{x.done ? <CheckCircle2 size={21}/> : <Circle size={21}/>}</button>
        <div className="min-w-0 flex-1"><p className={'text-xs font-bold '+(x.done ? 'text-slate-400 line-through' : '')}>{x.title}</p><p className="mt-1 text-xs text-slate-500">{et(x.category)}{x.due ? et(' · الموعد {date}', { date: fmtDay(x.due) ? `${fmtDay(x.due)} ${x.due.slice(0, 4)}` : arDate(x.due) }) : ''}</p></div>
        <button onClick={() => remove(x.id)} aria-label={t('goals-delete')} className="shrink-0 rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 size={15}/></button>
      </div>)}</div> : <div className="rounded-2xl bg-paper px-4 py-8 text-center dark:bg-night"><Target size={25} className="mx-auto text-brand"/><p className="mt-2 text-xs font-bold">{items.length ? t('goals-empty-filter') : t('goals-empty-none')}</p><p className="mt-1 text-xs text-slate-500">{t('goals-empty-hint')}</p></div>}
    </div>

    <div className="rounded-3xl border border-line bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2">
      <h3 className="mb-3 flex items-center gap-2 text-sm font-bold"><Trophy size={17} className="text-brass-deep"/>{t('goals-achievements')}</h3>
      <div className="grid grid-cols-2 gap-2">{milestones.map(m => { const unlocked = done >= m.count; return <div key={m.count} className={'rounded-2xl border p-3 '+(unlocked ? 'border-brass-deep/40 bg-brass-deep/10' : 'border-line bg-paper opacity-65 dark:border-night-line dark:bg-night')}><div className="flex items-center justify-between"><Award size={18} className={unlocked ? 'text-brass-deep' : 'text-slate-400'}/><span className="text-xs font-bold tabular-nums">{Math.min(done,m.count)}/{m.count}</span></div><p className="mt-2 text-xs font-bold">{et(m.title)}</p><p className="mt-1 text-xs leading-5 text-slate-500">{et(m.detail)}</p></div>})}</div>
    </div>
  </section>
}

