import { lazy, Suspense, useCallback } from 'react'
import { useAuthRole } from '../adminAuth'
import { PREVIEW_READONLY } from '../previewReadonly'
import { appForPath, mayKnock, mayOpenApp, onlyApp, pathForApp, DEFAULT_APP_ID } from './apps'
import { useShellRoute } from './useShellRoute'
import AppRail from './AppRail'
import NoAccess from './ui/NoAccess'
import './shell.css'
import './identity.css'

// One lazy entry per app. The Rafeeq entry is the console that already exists; the other four are state pages,
// and each one lives in its own folder so the isolation check can hold it to its own app's data and nothing else.
const SECTIONS = {
  rafeeq: lazy(() => import('./sections/rafeeq/Console')),
  tellmetoo: lazy(() => import('./sections/tellmetoo/Section')),
  cvlineo: lazy(() => import('./sections/cvlineo/Section')),
  readvoxa: lazy(() => import('./sections/readvoxa/Section')),
  kaffini: lazy(() => import('./sections/kaffini/Section')),
}

const boot = message => <div className="rfq-shell"><div className="rfq-shell-main"><div className="rfq-shell-boot">{message}</div></div></div>

export default function Shell() {
  const staff = useAuthRole()
  const { path, go } = useShellRoute()
  const app = onlyApp(staff) || appForPath(path)
  const Section = SECTIONS[app.id]

  // A section that has a server of its own proves who is asking with this sign-in, so it never needs Firebase itself.
  const user = staff.user
  const getToken = useCallback(async () => (user ? user.getIdToken() : null), [user])

  // Signing in is the Rafeeq console's own screen and it stays exactly where it was: the shell only appears once
  // there is a staff member to put in the rail. A signed-out visitor at /tellmetoo therefore gets the sign-in screen,
  // not a section page with a fake rail above it.
  if (staff.loading) return boot('جاري التحقق من صلاحية الحساب…')
  if (!staff.user || staff.error) {
    return (
      <Suspense fallback={boot('جاري فتح لوحة رفيق…')}>
        <SECTIONS.rafeeq />
      </Suspense>
    )
  }

  const allowed = mayOpenApp(app, staff) || mayKnock(app, staff)

  return (
    <div className="rfq-shell" dir="rtl">
      <AppRail activeId={app.id} staff={staff} onPick={next => go(pathForApp(next.id))} />
      <div className="rfq-shell-main">
        {allowed ? (
          <Suspense fallback={<div className="rfq-shell-boot">جاري الفتح…</div>}>
            <Section onBack={() => go(pathForApp(DEFAULT_APP_ID))} getToken={getToken} readOnly={PREVIEW_READONLY} />
          </Suspense>
        ) : (
          <NoAccess app={app} />
        )}
      </div>
    </div>
  )
}
