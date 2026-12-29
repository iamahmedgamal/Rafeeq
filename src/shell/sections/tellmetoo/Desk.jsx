import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createDesk, explain } from './api'
import { Say } from './hooks'
import { Problem } from './parts'
import { count, fullness, readPlace, writePlace } from './words'
import Reports from './Reports'
import People from './People'
import Bans from './Bans'
import Controls from './Controls'
import Daily from './Daily'
import Log from './Log'

const PAGES = [['reports', 'البلاغات'], ['people', 'الناس'], ['controls', 'التحكم'], ['daily', 'الأرقام'], ['bans', 'المحظورين'], ['log', 'السجل']]
const known = PAGES.map(([id]) => id)

// The page and the open person live after the # in the address, so a refresh, the Back button and a copied link all
// land in the same place. The shell owns the path before it.
function usePlace() {
  const [place, setPlace] = useState(() => readPlace(window.location.hash, known))
  useEffect(() => {
    const read = () => setPlace(readPlace(window.location.hash, known))
    window.addEventListener('popstate', read)
    return () => window.removeEventListener('popstate', read)
  }, [])
  const go = useCallback((page, more = {}) => {
    const next = { page, id: '', find: '', ...more }
    window.history.pushState({ ...(window.history.state || {}) }, '', window.location.pathname + window.location.search + writePlace(next))
    setPlace(next)
  }, [])
  return [place, go]
}

export default function Desk({ origin, getToken, readOnly }) {
  const desk = useMemo(() => createDesk({ origin, getToken, readOnly }), [origin, getToken, readOnly])
  const [place, go] = usePlace()
  const [summary, setSummary] = useState(null)
  const [failed, setFailed] = useState('')
  const [said, setSaid] = useState(null)
  const timer = useRef(0)

  const say = useCallback(text => {
    clearTimeout(timer.current)
    setSaid({ text, at: Date.now() })
    timer.current = setTimeout(() => setSaid(null), 3000)
  }, [])
  useEffect(() => () => clearTimeout(timer.current), [])

  const refresh = useCallback(() => desk.summary().then(data => { setSummary(data); setFailed('') }, async problem => {
    const id = problem.code === 'not_staff' ? await desk.myId() : ''
    setFailed(id ? <>{explain(problem)} رقم حسابك: <bdi dir="ltr">{id}</bdi></> : explain(problem))
  }), [desk])
  useEffect(() => {
    refresh()
    window.addEventListener('focus', refresh)
    return () => window.removeEventListener('focus', refresh)
  }, [refresh])

  const { page } = place
  const waiting = summary?.reports.open
  const nav = useRef(null)
  // On a phone the row of pages is wider than the screen, and the open one can be past its edge.
  useEffect(() => { nav.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }) }, [page, waiting])
  const number = value => (summary ? count(value(summary)) : '—')
  const full = summary?.space ? fullness(summary.space).filter(part => part.percent >= 80) : []
  const shared = { desk, readOnly }
  const findUser = handle => go('people', { find: handle })
  return (
    <Say.Provider value={say}>
      <dl className="tmt-numbers">
        <div><dt>حسابات</dt><dd>{number(s => s.accounts.total)}</dd><dd className="tmt-small">{summary && `${count(summary.accounts.week)} في آخر 7 أيام`}</dd></div>
        <div><dt>رسايل</dt><dd>{number(s => s.messages.total)}</dd><dd className="tmt-small">{summary && `${count(summary.messages.week)} في آخر 7 أيام`}</dd></div>
        <div><dt>في المتفلتر</dt><dd>{number(s => s.messages.filtered)}</dd></div>
        <div><dt>حسابات موقوفة</dt><dd>{number(s => s.accounts.suspended)}</dd></div>
      </dl>
      <nav className="tmt-nav" ref={nav} aria-label="أقسام TellMeToo">
        {PAGES.map(([id, label]) => (
          <button key={id} type="button" aria-current={page === id ? 'page' : undefined} onClick={() => go(id)}>
            {label}{id === 'reports' && waiting > 0 && <em aria-label={`${count(waiting)} مستنية قرار`}>{count(waiting)}</em>}
          </button>
        ))}
      </nav>
      <section className="tmt-page" key={page}>
        <h2>{PAGES.find(([id]) => id === page)[1]}</h2>
        {readOnly && <p className="tmt-note">{explain({ code: 'read_only' })}</p>}
        {full.map(part => <p key={part.name} className="tmt-note tmt-full">{part.name} واصلة {count(part.percent)}% من المساحة المجانية. لو اتملت، التطبيق هيقف. {part.name === 'الصور' && 'تقدر تقفل رفع الصور من التحكم.'}</p>)}
        <Problem retry={refresh}>{failed}</Problem>
        {page === 'reports' && <Reports {...shared} origin={origin} summary={summary} onClosed={refresh} onUser={findUser} />}
        {page === 'people' && <People {...shared} origin={origin} key={place.find} start={place.find} open={place.id} setOpen={id => go('people', { id, find: place.find })} onChanged={refresh} />}
        {page === 'controls' && <Controls {...shared} />}
        {page === 'daily' && <Daily desk={desk} space={summary?.space} onOpen={id => go('people', { id })} />}
        {page === 'bans' && <Bans {...shared} onUser={findUser} />}
        {page === 'log' && <Log desk={desk} onUser={findUser} />}
      </section>
      <p className="tmt-said" role="status" data-on={said ? '' : undefined} key={said?.at}>{said?.text}</p>
    </Say.Provider>
  )
}
