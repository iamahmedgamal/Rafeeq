import { useCallback, useEffect, useMemo, useState } from 'react'
import { createDesk, explain } from './api'
import { Problem } from './parts'
import { count } from './words'
import Reports from './Reports'
import People from './People'
import Bans from './Bans'
import Controls from './Controls'
import Daily from './Daily'
import Log from './Log'

const PAGES = [['reports', 'البلاغات'], ['people', 'الناس'], ['controls', 'التحكم'], ['daily', 'الأرقام'], ['bans', 'المحظورين'], ['log', 'السجل']]

export default function Desk({ origin, getToken, readOnly }) {
  const desk = useMemo(() => createDesk({ origin, getToken, readOnly }), [origin, getToken, readOnly])
  const [page, setPage] = useState('reports')
  const [find, setFind] = useState('')
  const [summary, setSummary] = useState(null)
  const [failed, setFailed] = useState('')

  const refresh = useCallback(() => desk.summary().then(data => { setSummary(data); setFailed('') }, async problem => {
    const id = problem.code === 'not_staff' ? await desk.myId() : ''
    setFailed(id ? <>{explain(problem)} رقم حسابك: <bdi dir="ltr">{id}</bdi></> : explain(problem))
  }), [desk])
  useEffect(() => {
    refresh()
    window.addEventListener('focus', refresh)
    return () => window.removeEventListener('focus', refresh)
  }, [refresh])

  const go = (next, query = '') => { setFind(query); setPage(next) }
  const number = value => (summary ? count(value(summary)) : '—')
  const shared = { desk, readOnly }
  return (
    <>
      <dl className="tmt-numbers">
        <div><dt>حسابات</dt><dd>{number(s => s.accounts.total)}</dd><dd className="tmt-small">{summary && `${count(summary.accounts.week)} في آخر 7 أيام`}</dd></div>
        <div><dt>رسايل</dt><dd>{number(s => s.messages.total)}</dd><dd className="tmt-small">{summary && `${count(summary.messages.week)} في آخر 7 أيام`}</dd></div>
        <div><dt>في المتفلتر</dt><dd>{number(s => s.messages.filtered)}</dd></div>
        <div><dt>حسابات موقوفة</dt><dd>{number(s => s.accounts.suspended)}</dd></div>
      </dl>
      <nav className="tmt-nav" aria-label="أقسام TellMeToo">
        {PAGES.map(([id, label]) => <button key={id} type="button" aria-current={page === id ? 'page' : undefined} onClick={() => go(id)}>{label}</button>)}
      </nav>
      <section className="tmt-page">
        <h2>{PAGES.find(([id]) => id === page)[1]}</h2>
        {readOnly && <p className="tmt-note">{explain({ code: 'read_only' })}</p>}
        <Problem retry={refresh}>{failed}</Problem>
        {page === 'reports' && <Reports {...shared} summary={summary} onClosed={refresh} onUser={handle => go('people', handle)} />}
        {page === 'people' && <People {...shared} start={find} onChanged={refresh} />}
        {page === 'controls' && <Controls {...shared} />}
        {page === 'daily' && <Daily desk={desk} />}
        {page === 'bans' && <Bans {...shared} />}
        {page === 'log' && <Log desk={desk} />}
      </section>
    </>
  )
}
