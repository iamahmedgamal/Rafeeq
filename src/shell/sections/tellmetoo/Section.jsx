// TellMeToo's dashboard. Everything on it comes live from TellMeToo's own server.
import { apiOrigin, siteOrigin } from './api'
import Desk from './Desk'
import './section.css'

export default function TellMeTooSection({ getToken, readOnly }) {
  return (
    <article className="tmt">
      <header className="tmt-head">
        <h1 dir="ltr">
          <svg viewBox="0 0 100 100" aria-hidden="true"><path d="M14 12H86V88H42L14 60Z" /><path d="M14 60H42V88Z" fill="#fff" /></svg>
          TellMeToo
        </h1>
        <a href={siteOrigin} target="_blank" rel="noreferrer">افتح التطبيق</a>
      </header>

      <Desk origin={apiOrigin} site={siteOrigin} getToken={getToken} readOnly={readOnly} />
    </article>
  )
}
