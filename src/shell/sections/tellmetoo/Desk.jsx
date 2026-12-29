import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createDesk, explain } from './api'
import { Say } from './hooks'
import { Problem } from './parts'
import { count, readPlace, writePlace } from './words'
import Reports from './Reports'
import People from './People'
import Bans from './Bans'
import Controls from './Controls'
import Home from './Home'
import Answers from './Answers'
import Numbers from './Numbers'
import Log from './Log'
import Notices from './Notices'
import Questions from './Questions'
import Held from './Held'
import Usage from './Usage'
import Support from './Support'

// In the order they are needed: what is happening, who is here, what is wrong, and how the app is set.
const GROUPS = [
  ['المتابعة', [['home', 'الرئيسية'], ['daily', 'الأرقام'], ['usage', 'الاستخدام']]],
  ['المحتوى', [['people', 'الناس'], ['answers', 'المنشور'], ['questions', 'بنك الأسئلة']]],
  ['الأمان', [['reports', 'البلاغات'], ['held', 'المراجعة'], ['bans', 'المحظورين'], ['support', 'الدعم']]],
  ['التطبيق', [['notices', 'الإشعارات'], ['controls', 'التحكم'], ['log', 'السجل']]],
]
const PAGES = GROUPS.flatMap(([, pages]) => pages)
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
    const next = { page, id: '', tab: '', find: '', ...more }
    window.history.pushState({ ...(window.history.state || {}) }, '', window.location.pathname + window.location.search + writePlace(next))
    setPlace(next)
  }, [])
  return [place, go]
}

export default function Desk({ origin, site, getToken, readOnly }) {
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
  const waiting = { reports: summary?.reports.open, held: summary?.held?.open, support: summary?.support?.open }
  const nav = useRef(null)
  // On a phone the row of pages is wider than the screen, and the open one can be past its edge.
  useEffect(() => { nav.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }) }, [page, waiting.reports, waiting.held, waiting.support])
  const shared = { desk, readOnly }
  const findUser = handle => go('people', { find: handle })
  return (
    <Say.Provider value={say}>
      <div className="tmt-frame">
        <nav className="tmt-nav" ref={nav} aria-label="أقسام TellMeToo">
          {GROUPS.map(([group, pages]) => (
            <div key={group} role="group" aria-label={group}>
              <span aria-hidden="true">{group}</span>
              {pages.map(([id, label]) => (
                <button key={id} type="button" aria-current={page === id ? 'page' : undefined} onClick={() => go(id)}>
                  {label}{waiting[id] > 0 && <em aria-label={`${count(waiting[id])} مستنية قرار`}>{count(waiting[id])}</em>}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <section className="tmt-page" key={page}>
          {!(page === 'people' && place.id) && <h2>{PAGES.find(([id]) => id === page)[1]}</h2>}
          {readOnly && <p className="tmt-note">{explain({ code: 'read_only' })}</p>}
          <Problem retry={refresh}>{failed}</Problem>
          {page === 'home' && <Home {...shared} summary={summary} go={go} />}
          {page === 'daily' && <Numbers desk={desk} space={summary?.space} />}
          {page === 'people' && <People {...shared} origin={site} key={place.find} start={place.find} open={place.id} tab={place.tab} setOpen={id => go('people', { id, find: place.find })} setTab={tab => go('people', { id: place.id, tab, find: place.find })} onNotify={handle => go('notices', { find: handle })} onChanged={refresh} />}
          {page === 'answers' && <Answers {...shared} onOpen={id => go('people', { id })} />}
          {page === 'reports' && <Reports {...shared} origin={site} summary={summary} onClosed={refresh} onUser={findUser} />}
          {page === 'held' && <Held {...shared} onOpen={id => go('people', { id })} onChanged={refresh} />}
          {page === 'questions' && <Questions {...shared} />}
          {page === 'support' && <Support {...shared} summary={summary} onOpen={id => go('people', { id })} onChanged={refresh} />}
          {page === 'usage' && <Usage desk={desk} />}
          {page === 'bans' && <Bans {...shared} onUser={findUser} onOpen={id => go('people', { id })} />}
          {page === 'notices' && <Notices {...shared} key={place.find} start={place.find} onOpen={id => go('people', { id })} />}
          {page === 'controls' && <Controls {...shared} />}
          {page === 'log' && <Log desk={desk} onUser={findUser} />}
        </section>
      </div>
      <p className="tmt-said" role="status" data-on={said ? '' : undefined} key={said?.at}>{said?.text}</p>
    </Say.Provider>
  )
}
