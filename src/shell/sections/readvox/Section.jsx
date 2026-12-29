// ReadVox reads like a page of a book: one narrow measure, generous leading, chapter headings in rust. The app reads
// long text aloud, so its section is set the way a reader wants to read — not the way a dashboard wants to report.
import { appById } from '../../apps'
import state from '../../state/readvox'
import './section.css'

export default function ReadVoxSection({ onBack }) {
  const app = appById('readvox')
  return (
    <article className="rvx" data-app={app.id}>
      <div className="rvx-page">
        <p className="rvx-ribbon">قيد التطوير · مفيش نسخة منشورة</p>
        <h1>ReadVox</h1>
        <p className="rvx-intro">{state.summary}</p>
        {state.facts.map(fact => (
          <section key={fact.k} className="rvx-chapter">
            <h2>{fact.k}</h2>
            <p>{fact.v}</p>
          </section>
        ))}
        <p className="rvx-colophon">{state.verdict}</p>
        <p className="rvx-mark">{state.source} · {state.updated}</p>
        <button type="button" className="rvx-back" onClick={onBack}>رجوع لرفيق</button>
      </div>
    </article>
  )
}
