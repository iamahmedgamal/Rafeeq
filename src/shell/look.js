// Day or night for the whole dashboard. One stored choice (the key Rafeeq's console has always used, so nobody loses
// theirs), one event to tell every open part of the page that it changed.
import { useCallback, useEffect, useState } from 'react'

const KEY = 'rfq_admin_dark'
const EVENT = 'rfq-look'

export function readLook() {
  try { return localStorage.getItem(KEY) !== '0' } catch { return true }
}

export function writeLook(dark) {
  // Storage can be closed in a private window; the choice then lasts the visit.
  try { localStorage.setItem(KEY, dark ? '1' : '0') } catch { /* kept for this visit only */ }
  window.dispatchEvent(new CustomEvent(EVENT, { detail: Boolean(dark) }))
}

export function watchLook(onChange) {
  const heard = event => onChange(event.detail)
  window.addEventListener(EVENT, heard)
  return () => window.removeEventListener(EVENT, heard)
}

export function useLook() {
  const [dark, setDark] = useState(readLook)
  useEffect(() => watchLook(setDark), [])
  const turn = useCallback(() => writeLook(!dark), [dark])
  return [dark, turn]
}
