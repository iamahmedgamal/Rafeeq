// TellMeToo reads like a moderation desk: a register of components with their state, and the gates that stand
// between it and a console. Dense rows, small labels, nothing decorative — the vocabulary of a review queue.
import { appById } from '../../apps'
import state from '../../state/tellmetoo'
import './section.css'

export default function TellMeTooSection({ onBack }) {
  const app = appById('tellmetoo')
  return (
    <article className="tmt" data-app={app.id}>
      <header className="tmt-head">
        <div>
          <p className="tmt-kicker">سجل حالة · مصدر داخلي</p>
          <h1>TellMeToo</h1>
          <p className="tmt-lead">{state.summary}</p>
        </div>
        <span className="tmt-flag">مفيش لوحة إشراف</span>
      </header>

      <div className="tmt-body">
        <section className="tmt-register">
          <h2>سجل المكوّنات</h2>
          <table>
            <thead>
              <tr><th>المكوّن</th><th>الحالة</th></tr>
            </thead>
            <tbody>
              {state.facts.map(fact => (
                <tr key={fact.k}>
                  <th scope="row">{fact.k}</th>
                  <td>{fact.v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <aside className="tmt-gates">
          <h2>بوابات قبل أي إشراف</h2>
          <ol>
            <li>نشر حقيقي، مش بناء محلي</li>
            <li>قاعدة بيانات حيّة بدل الـD1 المحلي</li>
            <li>تهيئة Firebase حقيقية بدل المُتحقِّق المحلي</li>
            <li>بعد كده: طابور بلاغات ومراجعة محتوى</li>
          </ol>
          <p className="tmt-note">{state.verdict}</p>
          <button type="button" className="tmt-back" onClick={onBack}>رجوع لرفيق</button>
          <p className="tmt-src">{state.source} · {state.updated}</p>
        </aside>
      </div>
    </article>
  )
}
