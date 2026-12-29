// One renderer for the apps that have no dashboard yet. It draws a real state page: the app's name, what it is,
// what exists today and where each line came from. It draws no chart and prints no figure, because a figure here
// would be invented — the one thing this dashboard must never do (Ahmed, 29 Dec 2026).
export default function StatePage({ app, state, onBack }) {
  return (
    <div className="rfq-app-page" data-app={app.id}>
      <header className="rfq-app-head">
        <div>
          <h1 className="rfq-app-title">{app.nameAr}</h1>
          <p className="rfq-app-summary">{state.summary}</p>
        </div>
        <span className="rfq-app-stamp">مفيش لوحة بيانات</span>
      </header>

      <div className="rfq-app-grid">
        <div>
          <ul className="rfq-app-facts">
            {state.facts.map(fact => (
              <li key={fact.k}>
                <dt>{fact.k}</dt>
                <dd>{fact.v}</dd>
              </li>
            ))}
          </ul>
          <button type="button" className="rfq-app-back" onClick={onBack}>رجوع لرفيق</button>
        </div>

        <aside className="rfq-app-side">
          <h2>الوضع الحالي</h2>
          <p className="rfq-app-verdict">{state.verdict}</p>
          <p className="rfq-app-source">
            المصدر: <bdi>{state.source}</bdi>
            <br />
            آخر تحديث للحالة: {state.updated}
          </p>
        </aside>
      </div>
    </div>
  )
}
