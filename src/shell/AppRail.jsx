// The app rail. It is 76px wide and never wider, so the console beside it always has the same room and never has to
// move when a pointer crosses the rail. Names and states open as an overlay on hover, on keyboard focus, or when the
// rail is pinned — and the pin is remembered, because a person who opened it once means it.
//
// The rail is also why the console's own fixed sidebar is inset by --rf-admin-inset: the console pins itself to the
// viewport edge, so without that offset it landed on top of the rail and the rail stopped working inside Rafeeq.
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
      <div className="rfq-shell-rail-inner">
        <div className="rfq-shell-rail-head">
          <button
            type="button"
            className="rfq-shell-pin"
            aria-pressed={pinned}
            title={pinned ? 'طيّ الأسماء' : 'فتح الأسماء'}
            aria-label={pinned ? 'طيّ قائمة التطبيقات' : 'فتح قائمة التطبيقات'}
            onClick={() => setPinned(open => !open)}
          >
            <span className="rfq-shell-brand">iJimmy<small>لوحة التطبيقات</small></span>
            <span className="rfq-shell-pin-mark" aria-hidden="true">{pinned ? '‹' : '›'}</span>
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
      </div>
      {/* On a phone the rail is a strip of marks, so the name of the app you are in needs one line of its own. */}
      <p className="rfq-shell-current">
        {SHELL_APPS.find(app => app.id === activeId)?.nameAr}
        <span>{SHELL_APPS.find(app => app.id === activeId)?.state}</span>
      </p>
    </nav>
  )
}
