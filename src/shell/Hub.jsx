// The front page of all the apps. It answers one question first: what is waiting for me, and where. Every row opens
// the exact screen that settles it. Each app answers for itself (sections/<app>/glance.js); this page holds no data and
// knows no app's database, so one app being slow or down never hides the others.
import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, LogOut, RotateCw } from 'lucide-react'
import { DEFAULT_APP_ID } from './apps'
import AppIcon from './ui/AppIcon'
import { counted, number, since, today } from './ui/words'

const GLANCES = {
  rafeeq: () => import('./sections/rafeeq/glance'),
  tellmetoo: () => import('./sections/tellmetoo/glance'),
  cvlineo: () => import('./sections/cvlineo/glance'),
  readvoxa: () => import('./sections/readvoxa/glance'),
  kaffini: () => import('./sections/kaffini/glance'),
}
const LIVE = [DEFAULT_APP_ID, 'tellmetoo']

function headline(apps, seen) {
  const live = apps.filter(app => LIVE.includes(app.id))
  if (live.some(app => !seen[app.id])) return 'بنشوف إيه اللي مستنيك…'
  const total = live.reduce((sum, app) => sum + (seen[app.id].waiting || []).reduce((all, row) => all + row.n, 0), 0)
  if (total) return `${counted(total, ['حاجة واحدة', 'حاجتين', 'حاجات', 'حاجة'])} ${total === 2 ? 'مستنيينك' : 'مستنياك'}`
  return live.some(app => seen[app.id].failed) ? 'فيه حاجات ماعرفناش نقراها' : 'مفيش حاجة مستنياك'
}

export default function Hub({ apps, staff, getToken, onOpen, onLeave }) {
  const [seen, setSeen] = useState({})
  const [asking, setAsking] = useState(false)
  // Who is asking is read when the question goes out: a new object for the same person must not ask every app again.
  const asker = useRef({})
  asker.current = { staff, getToken }
  const list = apps.map(app => app.id).join()

  const ask = useCallback(async () => {
    setAsking(true)
    await Promise.all(list.split(',').map(async id => {
      const answer = await GLANCES[id]().then(glance => glance.read(asker.current)).catch(() => ({ failed: 'مش عارفين نوصل للتطبيق ده دلوقتي.' }))
      setSeen(before => ({ ...before, [id]: answer }))
    }))
    setAsking(false)
  }, [list])
  useEffect(() => { ask() }, [ask])

  const live = apps.filter(app => LIVE.includes(app.id))
  const quiet = apps.filter(app => !LIVE.includes(app.id))
  const rows = live.flatMap(app => (seen[app.id]?.waiting || []).map(row => ({ ...row, app }))).sort((a, b) => Boolean(b.urgent) - Boolean(a.urgent))
  const done = live.every(app => seen[app.id])
  const silent = live.filter(app => seen[app.id]?.failed)

  return (
    <article className="rfq-page rfq-hub">
      <header>
        <div>
          <p>{today()}</p>
          <h1 aria-live="polite">{headline(apps, seen)}</h1>
        </div>
        <button type="button" onClick={ask} disabled={asking} data-busy={asking || undefined}><RotateCw aria-hidden="true" />تحديث</button>
      </header>

      <div className="rfq-hub-body">
        <section className="rfq-card rfq-queue" aria-label="المستني منك">
          {!done && !rows.length && <div className="rfq-wait" aria-hidden="true"><i /><i /><i /></div>}
          {rows.length > 0 && (
            <ul>
              {rows.map(row => (
                <li key={row.app.id + row.id}>
                  <button type="button" data-urgent={row.urgent || undefined} onClick={() => onOpen(row.app, row.go)}>
                    <AppIcon id={row.app.id} size={36} />
                    <span><b>{row.text}</b>{row.app.nameAr}</span>
                    <ChevronLeft aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {done && !rows.length && !silent.length && <p className="rfq-clear">كله متقفل. لما حد يبعت بلاغ أو يطلب دعم هيظهر هنا.</p>}
          {silent.map(app => <p key={app.id} className="rfq-failed"><b>{app.nameAr}</b>{seen[app.id].failed}</p>)}
        </section>

        <div className="rfq-hub-apps">
          {live.map(app => {
            const glance = seen[app.id]
            return (
              <button key={app.id} type="button" className="rfq-card rfq-live" onClick={() => onOpen(app)}>
                <span className="rfq-live-head">
                  <AppIcon id={app.id} size={52} />
                  <span><b>{app.nameAr}</b><span className="rfq-soft">{app.state}</span></span>
                  <ChevronLeft aria-hidden="true" />
                </span>
                {!glance && <span className="rfq-wait" aria-hidden="true"><i /></span>}
                {glance?.numbers?.length > 0 && (
                  <span className="rfq-numbers">
                    {glance.numbers.map(item => <span key={item.label}><b>{number(item.n)}</b><span>{item.label}</span></span>)}
                    {glance.period && <span className="rfq-soft">{glance.period}</span>}
                  </span>
                )}
                {glance && !glance.numbers?.length && <span className="rfq-soft">الأرقام مش متاحة دلوقتي.</span>}
              </button>
            )
          })}
          {quiet.length > 0 && (
            <ul className="rfq-card rfq-quiet">
              {quiet.map(app => (
                <li key={app.id}>
                  <button type="button" onClick={() => onOpen(app)}>
                    <AppIcon id={app.id} size={40} />
                    <span><b>{app.nameAr}</b><span className="rfq-soft">{seen[app.id]?.about || app.state}</span></span>
                    <span className="rfq-worked">{app.state}{seen[app.id]?.worked && <span className="rfq-soft">آخر شغل {since(seen[app.id].worked)}</span>}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <footer className="rfq-soft"><bdi dir="ltr">{staff.user.email}</bdi><button type="button" onClick={onLeave}><LogOut aria-hidden="true" />تسجيل الخروج</button></footer>
    </article>
  )
}
