// CVLineo reads like the product it is: a document. A sheet with a header, an index down one side and sections ruled
// like a CV — because that is what the app makes. What is missing is one line in the footer, not five empty rows.
import { appById } from '../../apps'
import state from '../../state/cvlineo'
import './section.css'

export default function CvlineoSection({ onBack }) {
  const app = appById('cvlineo')
  return (
    <article className="cvl" data-app={app.id}>
      <div className="cvl-sheet">
        <header className="cvl-sheet-head">
          <div>
            <p className="cvl-overline">منتج منشور</p>
            <h1>CVLineo</h1>
            <p className="cvl-tagline">{state.summary}</p>
          </div>
          <dl className="cvl-index">
            {state.has.map(item => <dt key={item.k}>{item.k}</dt>)}
          </dl>
        </header>

        <div className="cvl-sections">
          {state.has.map(item => (
            <section key={item.k} className="cvl-block">
              <h2>{item.k}</h2>
              <p>{item.v}</p>
            </section>
          ))}
        </div>

        <footer className="cvl-foot">
          <p className="cvl-verdict">{state.missing}</p>
          <p className="cvl-next">{state.next}</p>
          <div className="cvl-foot-row">
            <button type="button" className="cvl-back" onClick={onBack}>رجوع لرفيق</button>
            <span className="cvl-src">{state.source} · {state.updated}</span>
          </div>
        </footer>
      </div>
    </article>
  )
}
