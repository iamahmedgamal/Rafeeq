// TellMeToo: the moderation desk. Until its server is deployed there is nothing to read, so the page says what exists
// instead of showing zeros that look like statistics.
import state from '../../state/tellmetoo'
import { apiOrigin } from './api'
import Desk from './Desk'
import './section.css'

export default function TellMeTooSection({ onBack, getToken, readOnly }) {
  return (
    <article className="tmt">
      <header className="tmt-head">
        <h1 dir="ltr">
          <svg viewBox="0 0 100 100" aria-hidden="true"><path d="M14 12H86V88H42L14 60Z" /><path d="M14 60H42V88Z" fill="#fff" /></svg>
          TellMeToo
        </h1>
        <p>{state.summary}</p>
      </header>

      {apiOrigin ? (
        <Desk origin={apiOrigin} getToken={getToken} readOnly={readOnly} />
      ) : (
        <section className="tmt-state">
          <h2>{state.missing}</h2>
          <p>{state.next}</p>
          <dl>
            {state.has.map(item => <div key={item.k}><dt>{item.k}</dt><dd>{item.v}</dd></div>)}
          </dl>
          <p className="tmt-quiet">آخر تحديث للكلام ده {state.updated}</p>
          <button type="button" className="tmt-line" onClick={onBack}>رجوع لرفيق</button>
        </section>
      )}
    </article>
  )
}
