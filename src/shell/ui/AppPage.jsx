// The page of an app that has no server to manage yet. One layout for all of them, in the app's own colour: what it
// is, what works today, what is missing, and when its code last moved. Nothing here is a number the app does not have.
import { useEffect, useState } from 'react'
import { ExternalLink } from 'lucide-react'
import { appById } from '../apps'
import AppIcon from './AppIcon'
import { lastWork } from './lastWork'
import { since } from './words'

export default function AppPage({ id, state }) {
  const app = appById(id)
  const [worked, setWorked] = useState(null)
  useEffect(() => {
    let here = true
    lastWork(state.repo).then(at => here && setWorked(at), () => here && setWorked(0))
    return () => { here = false }
  }, [state.repo])
  return (
    <article className="rfq-page rfq-app" style={{ '--accent': app.accent, '--accent-dark': app.accentDark }}>
      <header>
        <AppIcon id={id} size={88} />
        <div>
          <h1>{app.nameAr}<span className="rfq-state">{app.state}</span></h1>
          <p>{state.summary}</p>
          <nav aria-label={`لينكات ${app.nameAr}`}>
            {state.site && <a data-main href={state.site} target="_blank" rel="noreferrer">افتح الموقع<ExternalLink aria-hidden="true" /></a>}
            <a href={`https://github.com/${state.repo}`} target="_blank" rel="noreferrer">الكود على GitHub<ExternalLink aria-hidden="true" /></a>
          </nav>
        </div>
      </header>
      <div className="rfq-app-body">
        <section className="rfq-card">
          <h2>الموجود دلوقتي</h2>
          <dl>{state.has.map(([what, how]) => <div key={what}><dt>{what}</dt><dd>{how}</dd></div>)}</dl>
        </section>
        <div>
          <section className="rfq-card" data-next>
            <h2>الخطوة الجاية</h2>
            <p>{state.next}</p>
          </section>
          <section className="rfq-card">
            <h2>الناقص</h2>
            <p>{state.missing}</p>
          </section>
          <section className="rfq-card">
            <h2>آخر شغل في الكود</h2>
            <p>{worked === null ? 'بنسأل GitHub…' : worked ? since(worked) : 'GitHub ماردش دلوقتي.'}</p>
          </section>
        </div>
      </div>
      <p className="rfq-soft">المعلومات دي متراجعة يوم {state.updated}.</p>
    </article>
  )
}
