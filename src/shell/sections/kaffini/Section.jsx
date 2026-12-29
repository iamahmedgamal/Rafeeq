// Kaffini reads like a shopping list: items down one side, the note beside each one, dotted leaders between them.
// It is a budget app whose trial prices are fictional, so this page looks like a list and says plainly that there
// is no live price behind any line — a receipt with nothing to total.
import { appById } from '../../apps'
import state from '../../state/kaffini'
import './section.css'

export default function KaffiniSection({ onBack }) {
  const app = appById('kaffini')
  return (
    <article className="kfn" data-app={app.id}>
      <div className="kfn-slip">
        <header className="kfn-head">
          <h1>كفّيني</h1>
          <p className="kfn-sub">{state.summary}</p>
          <p className="kfn-stamp">تجربة داخلية · مفيش أسعار حيّة</p>
        </header>
        <ul className="kfn-lines">
          {state.facts.map(fact => (
            <li key={fact.k}>
              <span className="kfn-item">{fact.k}</span>
              <span className="kfn-leader" aria-hidden="true" />
              <span className="kfn-value">{fact.v}</span>
            </li>
          ))}
        </ul>
        <p className="kfn-total">{state.verdict}</p>
        <div className="kfn-foot">
          <button type="button" className="kfn-back" onClick={onBack}>رجوع لرفيق</button>
          <span className="kfn-src">{state.source} · {state.updated}</span>
        </div>
      </div>
    </article>
  )
}
