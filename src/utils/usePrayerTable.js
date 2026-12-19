// The published prayer table can change while the app is open (19 Dec 2026). The screens that show times
// run their load in an effect keyed on the place and the day; without the table's own version in that key,
// a correction published at noon would sit unread until tomorrow. This hook is that version: it re-renders
// the screen when the publication changes, which re-runs the load, which recomputes the day with the new
// angle and reschedules the day's notifications.
import { useEffect, useState } from 'react'
import { prayerTableVersion, subscribePrayerTable } from '../data/prayerMethodParams.js'

export function usePrayerTableVersion() {
  const [version, setVersion] = useState(prayerTableVersion)
  useEffect(() => {
    setVersion(prayerTableVersion())
    return subscribePrayerTable(setVersion)
  }, [])
  return version
}
