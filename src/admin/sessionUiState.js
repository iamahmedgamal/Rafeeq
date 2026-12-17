import { useCallback, useState } from 'react'

// A dashboard section is mounted only while it is on screen, so a search box or a filter starts empty again the
// moment someone steps into another section and comes back. Muse's dashboard review (item 4) asks for the same
// state on return. Kept in sessionStorage under one key: the same lifetime as the opened-tabs memory beside it in
// Admin.jsx, and nothing leaves the browser.
const KEY = 'admin_ui_state'

function readAll() {
  try {
    const all = JSON.parse(sessionStorage.getItem(KEY) || '{}')
    return all && typeof all === 'object' ? all : {}
  } catch { return {} }
}

export function readUiState(key, fallback) {
  const all = readAll()
  return Object.prototype.hasOwnProperty.call(all, key) ? all[key] : fallback
}

export function writeUiState(key, value) {
  try {
    const all = readAll()
    all[key] = value
    sessionStorage.setItem(KEY, JSON.stringify(all))
  } catch {}
}

// Same shape as useState, so a screen keeps its own code and only the storage changes.
export function useUiState(key, initial) {
  const [value, setValue] = useState(() => readUiState(key, initial))
  const set = useCallback(next => {
    setValue(prev => {
      const resolved = typeof next === 'function' ? next(prev) : next
      writeUiState(key, resolved)
      return resolved
    })
  }, [key])
  return [value, set]
}
