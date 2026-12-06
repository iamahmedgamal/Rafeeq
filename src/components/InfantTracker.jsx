import { useEffect, useState } from 'react'
import { Baby, Clock, Moon, Thermometer, Droplets, Play, Square, Trash2 } from 'lucide-react'
import { quickTemp } from '../utils/infantLog'
import { loadFeedTimer, saveFeedTimer } from '../utils/infantTimer'

const KEY = 'rfq_fam_infant_logs_v1'
const readLogs = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] } }

export default function InfantTracker({ activeChild, vitals, setVitals }) {
  const [logs, setLogs] = useState(readLogs)
  const [feedStart, setFeedStartState] = useState(() => loadFeedTimer(localStorage))
  const setFeedStart = t => { saveFeedTimer(localStorage, t); setFeedStartState(t) }
  const [elapsedSec, setElapsedSec] = useState(0)
  const [tempVal, setTempVal] = useState('')
  const [note, setNote] = useState('')

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(logs)) } catch {}
  }, [logs])

  useEffect(() => {
    if (!feedStart) { setElapsedSec(0); return }
    const iv = setInterval(() => setElapsedSec(Math.floor((Date.now() - feedStart.startedAt) / 1000)), 1000)
    return () => clearInterval(iv)
  }, [feedStart])

  if (!activeChild) return null

  const childLogs = logs.filter(l => l.childId === activeChild.id)
  const last24h = childLogs.filter(l => Date.now() - l.ts <= 86400000)
  const feedCount = last24h.filter(l => l.type === 'feed').length
  const diaperCount = last24h.filter(l => l.type === 'diaper').length
  const sleepCount = last24h.filter(l => l.type === 'sleep').length

  const addLog = (type, detail, childId = activeChild.id) => {
    setLogs(prev => [{ id: 'inf_' + crypto.randomUUID(), childId, type, detail, ts: Date.now() }, ...prev].slice(0, 200))
    setNote('')
  }

  const stopFeedTimer = () => {
    const mins = Math.max(1, Math.round((Date.now() - feedStart.startedAt) / 60000))
    addLog('feed', `رضاعة (${mins} دقيقة)${feedStart.note ? ' · ' + feedStart.note : ''}`, feedStart.childId)
    setFeedStart(null)
  }

  const logTemp = e => {
    e.preventDefault()
    if (!tempVal.trim()) return
    const q = quickTemp({ vitals, memberId: activeChild.id, value: tempVal })
    if (q.vitals) setVitals(q.vitals)
    addLog('temp', `حرارة: ${tempVal.trim()}°`)
    setTempVal('')
  }

  const fmtTimer = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
  const labelFor = type => ({ feed: 'رضاعة', diaper: 'حفاضة', sleep: 'نوم', temp: 'حرارة' }[type] || type)

  return (
    <div className="space-y-3 rounded-3xl border border-softgray bg-white p-4 shadow-sm dark:border-night-line dark:bg-night-2">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-bold text-ink dark:text-softgray">
          <Baby size={17} className="text-coral" /> المتابعة اليومية السريعة ({activeChild.name})
        </h3>
        <span className="text-xs font-bold text-slate-500">آخر 24 ساعة</span>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center text-xs">
        <div className="rounded-2xl bg-cream p-2.5 dark:bg-night"><p className="text-base font-bold text-coral">{feedCount}</p><p className="text-xs text-slate-500">رضعة</p></div>
        <div className="rounded-2xl bg-cream p-2.5 dark:bg-night"><p className="text-base font-bold text-emerald">{diaperCount}</p><p className="text-xs text-slate-500">حفاضة</p></div>
        <div className="rounded-2xl bg-cream p-2.5 dark:bg-night"><p className="text-base font-bold text-lavender">{sleepCount}</p><p className="text-xs text-slate-500">قيلولة/نوم</p></div>
      </div>

      {feedStart && feedStart.childId !== activeChild.id && <p role="status" className="rounded-xl bg-amber-50 p-3 text-xs leading-6 text-amber-900 dark:bg-amber-950 dark:text-amber-100">مؤقت الرضاعة شغال لـ {feedStart.childName}، مش {activeChild.name}. الإيقاف هيحفظه في سجل {feedStart.childName} بس. ارجع لملفه عشان تشوف التسجيل.</p>}
      <div className="grid grid-cols-2 gap-2 text-xs">
        {!feedStart ? (
          <button onClick={() => setFeedStart({ startedAt: Date.now(), childId: activeChild.id, childName: activeChild.name, note })} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-coral px-3 py-2.5 font-bold text-white">
            <Play size={14} /> بدء مؤقت رضاعة
          </button>
        ) : (
          <button onClick={stopFeedTimer} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-navy px-3 py-2.5 font-bold text-white">
            <Square size={14} /> إيقاف وحفظ لـ {feedStart.childName} ({fmtTimer(elapsedSec)})
          </button>
        )}
        <button onClick={() => addLog('feed', 'رضاعة سريعة / ببرونة')} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-cream px-3 py-2.5 font-bold text-ink dark:bg-night dark:text-softgray">
          <Clock size={14} className="text-coral" /> تسجيل رضعة فوراً
        </button>
        <button onClick={() => addLog('diaper', 'تغيير حفاضة')} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-cream px-3 py-2.5 font-bold text-ink dark:bg-night dark:text-softgray">
          <Droplets size={14} className="text-emerald" /> حفاضة
        </button>
        <button onClick={() => addLog('sleep', 'وقت نوم')} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-cream px-3 py-2.5 font-bold text-ink dark:bg-night dark:text-softgray">
          <Moon size={14} className="text-lavender" /> نوم
        </button>
      </div>

      <form onSubmit={logTemp} className="flex gap-2 text-xs">
        <div className="relative flex-1">
          <Thermometer size={14} className="absolute right-3 top-2.5 text-slate-400" />
          <input type="number" step="0.1" min="34" max="43" value={tempVal} onChange={e => setTempVal(e.target.value)} placeholder="تسجيل درجة الحرارة (مثال: 37.2)" className="w-full rounded-xl border border-softgray bg-cream py-2 pl-3 pr-8 outline-none dark:border-night-line dark:bg-night" />
        </div>
        <button type="submit" className="rounded-xl bg-brand px-4 font-bold text-white">حفظ</button>
      </form>

      {!!childLogs.length && (
        <div className="space-y-1.5 border-t border-softgray pt-2.5 dark:border-night-line">
          {childLogs.slice(0, 5).map(l => (
            <div key={l.id} className="flex items-center justify-between rounded-xl bg-cream px-3 py-1.5 text-xs dark:bg-night">
              <span><strong>{labelFor(l.type)}:</strong> {l.detail}</span>
              <div className="flex items-center gap-2 text-slate-500">
                <span>{new Date(l.ts).toLocaleTimeString('ar-EG-u-nu-latn', { hour: '2-digit', minute: '2-digit' })}</span>
                <button onClick={() => setLogs(prev => prev.filter(x => x.id !== l.id))} aria-label="حذف"><Trash2 size={12} /></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
