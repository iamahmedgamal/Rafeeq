// TellMeToo's dashboard. Everything on it comes live from TellMeToo's own server.
import { apiOrigin, siteOrigin } from './api'
import Desk from './Desk'
import { Logo } from './parts'
import './section.css'

export default function TellMeTooSection({ getToken, readOnly }) {
  return (
    <article className="tmt">
      <header className="tmt-head">
        <h1 dir="ltr">
          <Logo />
          TellMeToo
        </h1>
        <a href={siteOrigin} target="_blank" rel="noreferrer">افتح التطبيق</a>
      </header>

      <Desk origin={apiOrigin} site={siteOrigin} getToken={getToken} readOnly={readOnly} />
    </article>
  )
}
