// TellMeToo reads like a moderation desk: a register of what is actually running, and one line for what is not.
import { appById } from '../../apps'
import state from '../../state/tellmetoo'
import './section.css'

export default function TellMeTooSection({ onBack }) {
  const app = appById('tellmetoo')
  return (
    <article className="tmt" data-app={app.id}>
      <header className="tmt-head">
        <div>
          <p className="tmt-kicker">مصدر داخلي · تجربة بمحتوى تجريبي</p>
          <h1>TellMeToo</h1>
          <p className="tmt-lead">{state.summary}</p>
        </div>
        <span className="tmt-flag">مفيش لوحة إشراف</span>
      </header>

      <div className="tmt-body">
        <section className="tmt-register">
          <h2>شغال دلوقتي</h2>
          <table>
            <tbody>
              {state.has.map(item => (
                <tr key={item.k}>
                  <th scope="row">{item.k}</th>
                  <td>{item.v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <aside className="tmt-gates">
          <h2>اللي واقف</h2>
          <p className="tmt-missing">{state.missing}</p>
          <p className="tmt-next">{state.next}</p>
          <button type="button" className="tmt-back" onClick={onBack}>رجوع لرفيق</button>
          <p className="tmt-src">{state.source} · {state.updated}</p>
        </aside>
      </div>
    </article>
  )
}
