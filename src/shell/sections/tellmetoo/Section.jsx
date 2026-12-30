// TellMeToo's dashboard. Everything on it comes live from TellMeToo's own server.
import { useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { apiOrigin, siteOrigin } from './api'
import Desk from './Desk'
import { Logo } from './parts'
import './section.css'

const LOOK = 'tmt_look'
// Light unless this person chose dark here before. Storage can be closed in a private window; the choice then lasts the visit.
const kept = () => { try { return localStorage.getItem(LOOK) === 'dark' ? 'dark' : 'light' } catch { return 'light' } }

export default function TellMeTooSection({ getToken, readOnly }) {
  const [look, setLook] = useState(kept)
  const turn = () => {
    const next = look === 'dark' ? 'light' : 'dark'
    setLook(next)
    try { localStorage.setItem(LOOK, next) } catch { /* kept for this visit only */ }
  }
  return (
    <article className="tmt" data-look={look}>
      <header className="tmt-head">
        <h1 dir="ltr">
          <Logo />
          TellMeToo
        </h1>
        <div>
          <button type="button" className="tmt-look" onClick={turn}>{look === 'dark' ? <><Sun aria-hidden="true" />فاتح</> : <><Moon aria-hidden="true" />غامق</>}</button>
          <a href={siteOrigin} target="_blank" rel="noreferrer">افتح التطبيق</a>
        </div>
      </header>

      <Desk origin={apiOrigin} site={siteOrigin} getToken={getToken} readOnly={readOnly} />
    </article>
  )
}
