// The rail: home, then every app this person can open, by its real icon. It never opens, closes or covers anything, so
// the console beside it never moves. On a phone it is one strip across the top.
//
// Rafeeq's console pins its own sidebar to the edge of the screen; --rf-admin-inset (shell.css) tells it how far the
// rail reaches so the two sit side by side.
import { LayoutGrid, Moon, Sun } from 'lucide-react'
import AppIcon from './ui/AppIcon'
import { useLook } from './look'

export default function AppRail({ apps, activeId, onHome, onPick }) {
  const [dark, turn] = useLook()
  return (
    <nav className="rfq-shell-rail" aria-label="التطبيقات">
      <ul>
        {onHome && (
          <li>
            <button type="button" aria-current={activeId ? undefined : 'page'} onClick={onHome}>
              <span className="rfq-rail-home" aria-hidden="true"><LayoutGrid /></span>
              <span>الكل</span>
            </button>
          </li>
        )}
        {apps.map(app => (
          <li key={app.id}>
            <button type="button" aria-current={app.id === activeId ? 'page' : undefined} onClick={() => onPick(app)}>
              <AppIcon id={app.id} size={40} />
              <span>{app.nameAr}</span>
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="rfq-rail-look" onClick={turn} aria-pressed={dark} aria-label="الوضع الليلي" title={dark ? 'الوضع الفاتح' : 'الوضع الليلي'}>
        {dark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
      </button>
    </nav>
  )
}
