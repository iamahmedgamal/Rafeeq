// TellMeToo's dashboard. Everything on it comes live from TellMeToo's own server.
import { apiOrigin, siteOrigin } from './api'
import Desk from './Desk'
import { Logo } from './parts'
import { useLook } from '../../look'
import { useState } from 'react'
import './section.css'

export default function TellMeTooSection({ getToken, readOnly }) {
  // The day/night switch in the rail turns every app's page, this one included.
  const [dark] = useLook()
  // The search box lives in this header, but it needs the pages the sign-in opens, so the desk puts it here.
  const [slot, setSlot] = useState(null)
  return (
    <article className="tmt" data-look={dark ? 'dark' : 'light'}>
      <header className="tmt-head">
        <h1 dir="ltr">
          <Logo />
          TellMeToo
        </h1>
        <div>
          <span className="tmt-find-slot" ref={setSlot} />
          <a href={siteOrigin} target="_blank" rel="noreferrer">افتح التطبيق</a>
        </div>
      </header>

      <Desk slot={slot} origin={apiOrigin} site={siteOrigin} getToken={getToken} readOnly={readOnly} />
    </article>
  )
}
