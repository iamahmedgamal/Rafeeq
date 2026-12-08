import { useEffect, useState } from 'react'

// Local aging only. This never starts a Firestore or Auth request.
export function useMetricClock() {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const tick = () => setNow(Date.now())
    const timer = setInterval(tick, 30000)
    return () => clearInterval(timer)
  }, [])
  return now
}
