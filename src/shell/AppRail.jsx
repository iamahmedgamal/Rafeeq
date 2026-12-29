// The app rail. It lists every app on the dashboard and nothing else: no counters, no badges, no "new" dots.
// A state line under the name says what the app actually is today, and a locked app says so before it is opened
// rather than after, because a person clicking into a refusal should have seen it coming.
import { SHELL_APPS, mayOpenApp } from './apps'

export default function AppRail({ activeId, onPick, staff }) {
  return (
    <nav className="rfq-shell-rail" aria-label="التطبيقات">
      <div className="rfq-shell-rail-head">
        <div className="rfq-shell-brand">
          iJimmy
          <small>لوحة التطبيقات</small>
        </div>
      </div>
      <ul className="rfq-shell-apps">
        {SHELL_APPS.map(app => {
          const open = mayOpenApp(app, staff)
          return (
            <li key={app.id}>
              <button
                type="button"
                className="rfq-shell-app"
                aria-current={app.id === activeId ? 'page' : undefined}
                style={{ '--app-accent': app.accent, '--app-accent-soft': app.accentSoft }}
                onClick={() => onPick(app)}
              >
                <span className="rfq-shell-mark" aria-hidden="true">{app.mark}</span>
                <span>
                  <span className="rfq-shell-name">{app.nameAr}</span>
                  <span className="rfq-shell-state">{app.state}</span>
                  {!open && <span className="rfq-shell-lock">مقفول لحسابك</span>}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      <div className="rfq-shell-foot">
        <b>{staff?.user?.email || '—'}</b>
        {staff?.role === 'owner' ? 'مالك' : 'فريق رفيق'}
      </div>
    </nav>
  )
}
