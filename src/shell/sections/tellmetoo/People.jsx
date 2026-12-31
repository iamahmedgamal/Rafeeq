import { useCallback, useEffect, useState } from 'react'
import { usePaged } from './hooks'
import { Face, Marks, Name, Paged, Tabs } from './parts'
import Person from './Person'
import { ago, count } from './words'

const STATES = [['', 'الكل'], ['active', 'شغالين'], ['suspended', 'موقوفين'], ['reported', 'اتبلّغ عنهم'], ['verified', 'موثّقين'], ['team', 'الفريق'], ['plus', 'معاهم Plus'], ['featured', 'مقترحين'], ['hidden', 'مخفيين'], ['googleTest', 'اختبار جوجل'], ['maybeTest', 'ممكن اختبار']]
const SORTS = [['new', 'الأحدث تسجيل'], ['seen', 'آخر ظهور'], ['messages', 'الأكتر رسايل'], ['followers', 'الأكتر متابعين'], ['reports', 'الأكتر بلاغات']]

export default function People({ desk, origin, readOnly, start = '', open, tab, setOpen, setTab, onNotify, onChanged }) {
  const [typed, setTyped] = useState(start)
  const [query, setQuery] = useState(start)
  const [status, setStatus] = useState('')
  const [sort, setSort] = useState('new')
  useEffect(() => {
    const timer = setTimeout(() => setQuery(typed.trim().replace(/^[/@]/, '')), 300)
    return () => clearTimeout(timer)
  }, [typed])
  const list = usePaged(useCallback(cursor => desk.users(query, status, sort, cursor), [desk, query, status, sort]))

  if (open) return <Person key={open} id={open} tab={tab} setTab={setTab} onNotify={onNotify} onOpen={setOpen} desk={desk} origin={origin} readOnly={readOnly} onBack={() => setOpen('')} onChanged={() => { list.reload(); onChanged() }} />
  return (
    <>
      <div className="tmt-bar">
        <input className="tmt-search" type="search" dir="auto" placeholder="اسم أو لينك أو إيميل" aria-label="دوّر على يوزر" value={typed} onChange={event => setTyped(event.target.value)} />
        <label className="tmt-sort">الترتيب <select value={sort} onChange={event => setSort(event.target.value)}>{SORTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      </div>
      <Tabs label="الحالة" tabs={STATES} value={status} onChange={setStatus} />
      <Paged list={list} empty={query || status ? 'مفيش حد كده.' : 'لسه مفيش حسابات.'}>
        <div className="tmt-panel tmt-people">
          <p aria-hidden="true"><span>الاسم</span><span>رسايل</span><span>متابعين</span><span>بلاغات</span><span>آخر ظهور</span><span>سجّل</span></p>
          <ul>
            {list.items?.map(user => (
              <li key={user.id}>
                <button type="button" onClick={() => setOpen(user.id)}>
                  <span className="tmt-someone"><Face user={user} /><Name user={user} /><span><Marks user={user} /></span></span>
                  <span data-label="رسايل">{count(user.messages)}</span>
                  <span data-label="متابعين" data-none={!user.followers || undefined}>{count(user.followers)}</span>
                  <span data-label="بلاغات" data-none={!user.reports || undefined} className={user.reports ? 'tmt-red' : undefined}>{count(user.reports)}</span>
                  <span data-label="ظهر">{user.seen ? ago(user.seen) : '—'}</span>
                  <span data-label="سجّل">{ago(user.created)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </Paged>
    </>
  )
}
