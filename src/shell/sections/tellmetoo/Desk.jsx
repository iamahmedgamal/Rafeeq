import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { BarChart3, Bell, ChevronDown, Coins as CoinsIcon, Eye, Flag, HelpCircle, Home as HomeIcon, LifeBuoy, ListChecks, Menu, MessageSquare, ShieldOff, SlidersHorizontal, TrendingUp, TriangleAlert, UserCog, Users } from 'lucide-react'
import { createDesk, explain } from './api'
import { May, Say } from './hooks'
import { Loading, Problem } from './parts'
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
import Crashes from './Crashes'
import Coins from './Coins'
import Team from './Team'
import Find from './Find'

// In the order they are needed: what is happening, who is here, what is wrong, and how the app is set.
const GROUPS = [
  ['المتابعة', [['home', 'الرئيسية'], ['daily', 'الأرقام'], ['usage', 'الاستخدام']]],
  ['المحتوى', [['people', 'الناس'], ['answers', 'المنشور'], ['questions', 'بنك الأسئلة']]],
  ['الأمان', [['reports', 'البلاغات'], ['held', 'المراجعة'], ['bans', 'المحظورين'], ['support', 'الدعم']]],
  ['التطبيق', [['notices', 'الإشعارات'], ['controls', 'التحكم'], ['coins', 'العملات والهدايا'], ['crashes', 'الأعطال'], ['team', 'المشرفين'], ['log', 'السجل']]],
]
const ICONS = { home: HomeIcon, daily: BarChart3, usage: TrendingUp, people: Users, answers: MessageSquare, questions: HelpCircle, reports: Flag, held: Eye, bans: ShieldOff, support: LifeBuoy, notices: Bell, controls: SlidersHorizontal, coins: CoinsIcon, crashes: TriangleAlert, team: UserCog, log: ListChecks }
const PAGES = GROUPS.flatMap(([, pages]) => pages)
const known = PAGES.map(([id]) => id)
// Which right opens each page. A page named after its right is not listed.
const RIGHT = { home: 'numbers', daily: 'numbers', usage: 'numbers', answers: 'content', questions: 'content', reports: 'safety', held: 'safety', bans: 'safety', controls: 'app', crashes: 'app', team: 'owner', coins: 'owner', log: 'owner' }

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

export default function Desk({ slot, origin, site, getToken, readOnly }) {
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

  // The owner has no list of rights, and gets everything.
  const can = summary?.me?.can
  const may = useCallback(right => !can || can.includes(right), [can])
  const opens = id => may(RIGHT[id] || id)
  const page = opens(place.page) ? place.page : known.find(opens)
  const waiting = { reports: summary?.reports?.open, held: (summary?.held?.open || 0) + (summary?.pics?.open || 0), support: summary?.support?.open }
  // On a phone the pages are folded behind one button.
  const [menu, setMenu] = useState(false)
  const nav = useRef(null)
  useEffect(() => {
    if (!menu) return undefined
    const away = event => { if (event.key === 'Escape' || (event.type === 'pointerdown' && !nav.current?.contains(event.target))) setMenu(false) }
    window.addEventListener('keydown', away)
    window.addEventListener('pointerdown', away)
    return () => { window.removeEventListener('keydown', away); window.removeEventListener('pointerdown', away) }
  }, [menu])
  const all = Object.entries(waiting).reduce((sum, [id, n]) => sum + (opens(id) && n > 0 ? n : 0), 0)
  // The browser tab says how many things are waiting, so it can be seen from another tab without opening this one.
  useEffect(() => { document.title = all ? `(${all}) TellMeToo — iJimmy` : 'TellMeToo — iJimmy' }, [all])
  const shared = { desk, readOnly }
  const person = more => (may('people') ? go('people', more) : say('صفحات الناس مش من صلاحياتك'))
  const findUser = handle => person({ find: handle })
  const openUser = id => person({ id })
  if (!summary) return failed ? <div className="tmt-page"><Problem retry={refresh}>{failed}</Problem></div> : <div className="tmt-page"><Loading /></div>
  return (
    <Say.Provider value={say}><May.Provider value={may}>
      {slot && createPortal(<Find desk={desk} pages={PAGES} opens={opens} may={may} go={go} />, slot)}
      <div className="tmt-frame">
        <nav className="tmt-nav" ref={nav} data-open={menu || undefined} aria-label="أقسام TellMeToo">
          <button type="button" className="tmt-open" aria-expanded={menu} onClick={() => setMenu(!menu)}><Menu aria-hidden="true" />{PAGES.find(([id]) => id === page)[1]}{all > 0 && <em aria-label={`${count(all)} مستنية قرار`}>{count(all)}</em>}<ChevronDown aria-hidden="true" /></button>
          <section>
          {GROUPS.map(([group, all]) => [group, all.filter(([id]) => opens(id))]).filter(([, pages]) => pages.length).map(([group, pages]) => (
            <div key={group} role="group" aria-label={group}>
              <span aria-hidden="true">{group}</span>
              {pages.map(([id, label]) => { const Icon = ICONS[id]; return (
                <button key={id} type="button" aria-current={page === id ? 'page' : undefined} onClick={() => { setMenu(false); go(id) }}>
                  <Icon aria-hidden="true" />{label}{waiting[id] > 0 && <em aria-label={`${count(waiting[id])} مستنية قرار`}>{count(waiting[id])}</em>}
                </button>
              ) })}
            </div>
          ))}
          </section>
        </nav>
        <section className="tmt-page" key={page}>
          {!(page === 'people' && place.id) && <h2>{PAGES.find(([id]) => id === page)[1]}</h2>}
          {readOnly && <p className="tmt-note">{explain({ code: 'read_only' })}</p>}
          <Problem retry={refresh}>{failed}</Problem>
          {page === 'home' && <Home {...shared} summary={summary} go={go} />}
          {page === 'daily' && <Numbers desk={desk} space={summary?.space} />}
          {page === 'people' && <People {...shared} origin={site} key={place.find} start={place.find} open={place.id} tab={place.tab} setOpen={id => go('people', { id, find: place.find })} setTab={tab => go('people', { id: place.id, tab, find: place.find })} onNotify={handle => go('notices', { find: handle })} onChanged={refresh} />}
          {page === 'answers' && <Answers {...shared} onOpen={openUser} />}
          {page === 'reports' && <Reports {...shared} origin={site} summary={summary} onClosed={refresh} onUser={findUser} />}
          {page === 'held' && <Held {...shared} summary={summary} onOpen={openUser} onChanged={refresh} />}
          {page === 'questions' && <Questions {...shared} />}
          {page === 'support' && <Support {...shared} summary={summary} onOpen={openUser} onChanged={refresh} />}
          {page === 'usage' && <Usage desk={desk} />}
          {page === 'bans' && <Bans {...shared} onUser={findUser} onOpen={openUser} />}
          {page === 'notices' && <Notices {...shared} key={place.find} start={place.find} onOpen={openUser} />}
          {page === 'controls' && <Controls {...shared} tab={place.id} setTab={id => go('controls', { id })} />}
          {page === 'coins' && <Coins {...shared} tab={place.id} setTab={id => go('coins', { id })} onOpen={openUser} />}
          {page === 'crashes' && <Crashes {...shared} onChanged={refresh} />}
          {page === 'team' && <Team {...shared} onOpen={openUser} onLog={id => go('log', { find: id })} />}
          {page === 'log' && <Log desk={desk} key={place.find} start={place.find} onUser={findUser} />}
        </section>
      </div>
      <p className="tmt-said" role="status" data-on={said ? '' : undefined} key={said?.at}>{said?.text}</p>
    </May.Provider></Say.Provider>
  )
}
