// ReadVoxa reads like a page of a book: one narrow measure, generous leading, chapter headings in rust. The app reads
// long text aloud, so its section is set the way a reader wants to read — not the way a dashboard wants to report.
// What exists is written as chapters; what does not exist is said once, in the colophon, not repeated down the page.
import { appById } from '../../apps'
import state from '../../state/readvoxa'
import './section.css'

export default function ReadVoxaSection({ onBack }) {
  const app = appById('readvoxa')
  return (
    <article className="rvx" data-app={app.id}>
      <div className="rvx-page">
        <h1>ReadVoxa</h1>
        <p className="rvx-ribbon">قيد التطوير · نسخة محلية</p>
        <p className="rvx-intro">{state.summary}</p>
        {state.has.map(item => (
          <section key={item.k} className="rvx-chapter">
            <h2>{item.k}</h2>
            <p>{item.v}</p>
          </section>
        ))}
        <p className="rvx-colophon">{state.missing}</p>
        <p className="rvx-next">{state.next}</p>
        <p className="rvx-mark">{state.source} · {state.updated}</p>
        <button type="button" className="rvx-back" onClick={onBack}>رجوع لرفيق</button>
      </div>
    </article>
  )
}
