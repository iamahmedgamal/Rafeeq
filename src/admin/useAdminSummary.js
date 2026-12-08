import { useCallback, useEffect, useRef, useState } from 'react'
import { adminApi } from './api'
import { SUMMARY_CACHE_KEY, SUMMARY_ENDPOINT, parseSummary, readCache } from './summaryModel.js'

// One call per open. On any failure keep the last copy saved in this browser, with its own timestamp. No error banner.
export function useAdminSummary() {
  const [summary, setSummary] = useState(() => { try { return readCache(localStorage.getItem(SUMMARY_CACHE_KEY)) } catch { return null } })
  const [state, setState] = useState('loading')
  const busy = useRef(false)
  const load = useCallback(async () => {
    if (busy.current) return
    busy.current = true; setState('loading')
    try {
      const res = await adminApi(SUMMARY_ENDPOINT, { action: 'stats_summary' })
      const next = res.ok ? parseSummary(res) : null
      if (next) { setSummary(next); try { localStorage.setItem(SUMMARY_CACHE_KEY, JSON.stringify(next)) } catch {} setState('fresh') }
      else setState('offline')
    } catch { setState('offline') } finally { busy.current = false }
  }, [])
  useEffect(() => { void load() }, [load])
  return { summary, state, reload: load }
}
