import { lazy, Suspense, useCallback, useEffect } from 'react'
import { endStaffSession, useAuthRole } from '../adminAuth'
import { PREVIEW_READONLY } from '../previewReadonly'
import { appForPath, HUB_PATH, mayKnock, mayOpenApp, onlyApp, openApps } from './apps'
import { useShellRoute } from './useShellRoute'
import { useLook } from './look'
import AppRail from './AppRail'
import Hub from './Hub'
import NoAccess from './ui/NoAccess'
import { iconUrl } from './ui/AppIcon'
import './shell.css'

// One lazy entry per app. Each one lives in its own folder so the isolation check can hold it to its own app's data and
// nothing else.
const SECTIONS = {
  rafeeq: lazy(() => import('./sections/rafeeq/Console')),
  tellmetoo: lazy(() => import('./sections/tellmetoo/Section')),
  cvlineo: lazy(() => import('./sections/cvlineo/Section')),
  readvoxa: lazy(() => import('./sections/readvoxa/Section')),
  kaffini: lazy(() => import('./sections/kaffini/Section')),
}

export default function Shell() {
  const staff = useAuthRole()
  const { path, go } = useShellRoute()
  const [dark] = useLook()
  const look = dark ? 'dark' : 'light'
  const mine = openApps(staff)
  // The page of all the apps is for someone who has more than one. With one app, the root is that app.
  const app = onlyApp(staff) || appForPath(path) || (mine.length === 1 ? mine[0] : null)

  // A section that has a server of its own proves who is asking with this sign-in, so it never needs Firebase itself.
  const user = staff.user
  const getToken = useCallback(async () => (user ? user.getIdToken() : null), [user])

  // Rafeeq's console names the tab itself while it is open.
  const title = app?.id === 'rafeeq' ? '' : app ? `${app.nameAr} — iJimmy` : 'iJimmy'
  useEffect(() => { if (title) document.title = title }, [title])
  // The browser tab shows the open app's own icon, so TellMeToo is not wearing Rafeeq's R. The page of all the apps keeps
  // the site's icon from index.html.
  const tabIcon = (app && iconUrl(app.id)) || '/icon.svg'
  useEffect(() => {
    const link = document.querySelector('link[rel="icon"]')
    if (!link) return
    link.href = tabIcon
    link.type = tabIcon.endsWith('.png') ? 'image/png' : 'image/svg+xml'
  }, [tabIcon])

  const boot = message => <div className="rfq-shell" data-look={look} dir="rtl"><p className="rfq-shell-boot" role="status">{message}</p></div>

  // Signing in is the Rafeeq console's own screen, at every address: the shell only appears once there is someone to
  // show it to. The same screen tells an account with no rights at all who it is, and lets it sign out.
  if (staff.loading) return boot('بنتأكد من حسابك…')
  if (!staff.user || staff.error || (!mine.length && !mayKnock(app, staff))) {
    return (
      <Suspense fallback={boot('بنفتح اللوحة…')}>
        <SECTIONS.rafeeq />
      </Suspense>
    )
  }

  const Section = app && SECTIONS[app.id]
  const open = (next, to) => go(next.path, to)

  return (
    <div className="rfq-shell" data-look={look} dir="rtl">
      {mine.length > 0 && <AppRail apps={mine} activeId={app?.id} onHome={mine.length > 1 ? () => go(HUB_PATH) : null} onPick={open} />}
      <div className="rfq-shell-main">
        {!app && <Hub apps={mine} staff={staff} getToken={getToken} onOpen={open} onLeave={endStaffSession} />}
        {app && !(mayOpenApp(app, staff) || mayKnock(app, staff)) && <NoAccess app={app} />}
        {app && (mayOpenApp(app, staff) || mayKnock(app, staff)) && (
          <Suspense fallback={<p className="rfq-shell-boot" role="status">بنفتح {app.nameAr}…</p>}>
            <Section getToken={getToken} readOnly={PREVIEW_READONLY} />
          </Suspense>
        )}
      </div>
    </div>
  )
}
