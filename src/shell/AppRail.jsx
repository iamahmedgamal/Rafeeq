// The app rail. Collapsed to marks by default (76px) and opens to names and states on hover, on keyboard focus, or
// when pinned open with the button — and it remembers which of those a person left it in. A rail that only ever
// shows marks hides what each app actually is; a rail that only ever shows names takes 252px away from a console
// that already has its own sidebar. This does both, and the choice survives a reload.
import { useEffect, useState } from 'react'
import { SHELL_APPS, mayOpenApp } from './apps'

const STORE_KEY = 'rfq_shell_rail_open'

function readPinned() {
  try {
    return localStorage.getItem(STORE_KEY) !== '0'
  } catch {
    return true
  }
}

export default function AppRail({ activeId, onPick, staff }) {
  const [pinned, setPinned] = useState(readPinned)

  useEffect(() => {
    try {
      localStorage.setItem(STORE_KEY, pinned ? '1' : '0')
    } catch {}
  }, [pinned])

  return (
    <nav className="rfq-shell-rail" aria-label="التطبيقات" data-pinned={pinned ? 'open' : 'collapsed'}>
      <div className="rfq-shell-rail-head">
        <button
          type="button"
          className="rfq-shell-pin"
          aria-pressed={pinned}
          aria-label={pinned ? 'طيّ قائمة التطبيقات' : 'فتح قائمة التطبيقات'}
          onClick={() => setPinned(open => !open)}
        >
          <span className="rfq-shell-brand">iJimmy<small>لوحة التطبيقات</small></span>
          <span className="rfq-shell-pin-mark" aria-hidden="true">{pinned ? '«' : '»'}</span>
        </button>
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
                title={`${app.nameAr} · ${app.state}`}
                style={{ '--app-accent': app.accent, '--app-accent-soft': app.accentSoft }}
                onClick={() => onPick(app)}
              >
                <span className="rfq-shell-mark" aria-hidden="true">{app.mark}</span>
                <span className="rfq-shell-label">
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
