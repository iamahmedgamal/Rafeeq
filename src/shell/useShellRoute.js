// The dashboard's address bar. Each app lives at its own path on the same host (Ahmed's decision, 29 Dec 2026:
// one domain, one deploy, one sign-in), so the shell only has to keep the path and the screen in step.
//
// pushState carries the history state forward instead of replacing it: the Rafeeq console keeps its own selected
// section in window.history.state (rafeeqAdminTab), and wiping that object on an app switch would send the console
// back to its first tab when a person returns to it.
import { useEffect, useState } from 'react'

const normalise = pathname => '/' + String(pathname || '/').split('/').filter(Boolean).join('/')

export function useShellRoute() {
  const [path, setPath] = useState(() => normalise(window.location.pathname))

  useEffect(() => {
    const onPop = () => setPath(normalise(window.location.pathname))
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  // `to` can name a place inside the app: a hash (TellMeToo) or a piece of history state (Rafeeq's console tab).
  const go = (nextPath, to = {}) => {
    const next = normalise(nextPath)
    if (next === path && !to.hash && !to.state) return
    window.history.pushState({ ...(window.history.state || {}), ...to.state }, '', next + window.location.search + (to.hash ? `#${to.hash}` : ''))
    setPath(next)
    window.scrollTo({ top: 0 })
  }

  return { path, go }
}
