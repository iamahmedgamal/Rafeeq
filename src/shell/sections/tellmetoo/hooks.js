import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { explain } from './api'
import { merge } from './words'

// A list that arrives in pages. `load(cursor)` must be stable (useCallback): a new function means a new list.
// Two loads can be in the air at once (a new search, a window coming back into focus); only the newest may paint.
export function usePaged(load) {
  const [items, setItems] = useState(null)
  const [next, setNext] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const turn = useRef(0)

  const reload = useCallback(async () => {
    const mine = ++turn.current
    setError('')
    try {
      const page = await load()
      if (mine !== turn.current) return
      setItems(page.items)
      setNext(page.next)
    } catch (problem) {
      if (mine === turn.current) setError(explain(problem))
    }
  }, [load])

  useEffect(() => {
    setItems(null)
    setNext(null)
    reload()
    return () => { turn.current++ }
  }, [reload])

  const more = async () => {
    const mine = turn.current
    setBusy(true)
    try {
      const page = await load(next)
      if (mine === turn.current) {
        setItems(old => merge(old, page.items))
        setNext(page.next)
      }
    } catch (problem) {
      if (mine === turn.current) setError(explain(problem))
    } finally {
      setBusy(false)
    }
  }

  // A load that started before this removal would bring the row back, so it is dropped.
  const remove = id => {
    turn.current++
    setItems(old => old.filter(item => item.id !== id))
  }

  const change = fresh => setItems(old => old.map(item => (item.id === fresh.id ? fresh : item)))

  return { items, next, error, busy, reload, more, remove, change }
}

// One answer from the server. `load` must be stable (useCallback). While a new one is on its way the old one stays on
// screen, marked stale, so nothing jumps.
export function useFetched(load) {
  const [state, setState] = useState({ data: null, failed: '', stale: false })
  const turn = useRef(0)
  const reload = useCallback(() => {
    const mine = ++turn.current
    setState(old => ({ ...old, failed: '', stale: true }))
    return load().then(
      data => { if (mine === turn.current) setState({ data, failed: '', stale: false }) },
      problem => { if (mine === turn.current) setState(old => ({ ...old, failed: explain(problem), stale: false })) },
    )
  }, [load])
  useEffect(() => {
    reload()
    return () => { turn.current++ }
  }, [reload])
  const set = useCallback(data => { turn.current++; setState({ data, failed: '', stale: false }) }, [])
  return { ...state, reload, set }
}

// What the signed-in person may open. The owner may open everything; the server checks again on every call.
export const May = createContext(() => true)

// The short line at the bottom of the screen that says a change went through.
export const Say = createContext(() => {})

// One button press at a time, with its own error beside it and `done` said once it worked. Resolves to the result, or
// undefined when it failed.
export function useAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const say = useContext(Say)
  const run = useCallback(async (work, done) => {
    setBusy(true)
    setError('')
    try {
      const result = await work()
      if (done) say(done)
      return result
    } catch (problem) {
      setError(explain(problem))
      return undefined
    } finally {
      setBusy(false)
    }
  }, [say])
  return { busy, error, run }
}
