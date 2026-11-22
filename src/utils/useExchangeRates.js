import { useCallback, useEffect, useState } from 'react'
import { fetchExchangeRates } from './freeApis'

export function useExchangeRates(active = true) {
  const [snapshot, setSnapshot] = useState(null)
  const [loading, setLoading] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  const refresh = useCallback(() => setRefreshKey(value => value + 1), [])
  useEffect(() => {
    if (!active) { setSnapshot(null); return }
    let live = true
    const load = async () => {
      if (live) setLoading(true)
      try {
        const value = await fetchExchangeRates()
        if (live) setSnapshot(value)
      } catch {
        if (live) setSnapshot(null)
      } finally {
        if (live) setLoading(false)
      }
    }
    load()
    const interval = setInterval(load, 15 * 60 * 1000)
    const onVisible = () => { if (!document.hidden) load() }
    document.addEventListener('visibilitychange', onVisible)
    return () => { live = false; clearInterval(interval); document.removeEventListener('visibilitychange', onVisible) }
  }, [active, refreshKey])
  return { snapshot, loading, refresh }
}
