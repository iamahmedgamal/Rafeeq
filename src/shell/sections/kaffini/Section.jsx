// Kaffini reads like a shopping list: items down one side, the note beside each one, dotted leaders between them.
// It is a budget app whose trial prices are fictional, so this page looks like a list and says plainly, once, that
// there is no live price behind it — a slip with nothing to total.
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
          <p className="kfn-stamp">تجربة داخلية</p>
        </header>
        <ul className="kfn-lines">
          {state.has.map(item => (
            <li key={item.k}>
              <span className="kfn-item">{item.k}</span>
              <span className="kfn-leader" aria-hidden="true" />
              <span className="kfn-value">{item.v}</span>
            </li>
          ))}
        </ul>
        <p className="kfn-total">{state.missing}</p>
        <p className="kfn-next">{state.next}</p>
        <div className="kfn-foot">
          <button type="button" className="kfn-back" onClick={onBack}>رجوع لرفيق</button>
          <span className="kfn-src">{state.source} · {state.updated}</span>
        </div>
      </div>
    </article>
  )
}
