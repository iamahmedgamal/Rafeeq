import { useCallback, useState } from 'react'
import { lastReadParts, nextReadSnapshot } from './lastRead'
import { arDate } from '../utils/dateFormat'
import { adminText } from './adminI18n.js'

// The read state a screen already keeps, with the time of its last finished read beside it. A screen that holds its
// state with useState('idle') swaps that call for this one and keeps writing setState('ready') exactly as before;
// the stamp follows the state. Nothing global is involved, so two screens never share a clock.
export function useReadState(initial = 'idle') {
  const [snap, setSnap] = useState({ state: initial, lastRead: null })
  const set = useCallback(next => setSnap(previous => nextReadSnapshot(previous, next)), [])
  return [snap.state, set, snap.lastRead]
}

// «آخر قراءة: 23:18». After a failed read the same time is shown, but it says ناجحة, because the failed attempt is
// the card's own state line and this line must not contradict it.
export default function LastRead({ at, state = 'ready', className = '', lang = 'ar' }) {
  const parts = lastReadParts(at)
  if (!parts) return null
  return (
    <p className={'text-xs leading-6 text-slate-500 dark:text-slate-400 ' + className}>
      {adminText(lang, state === 'error' ? 'آخر قراءة ناجحة: ' : 'آخر قراءة: ')}
      {/* The time is isolated and left-to-right: in an RTL line «20:19» reads as 2019, and the clock is Cairo's. */}
      <bdi>{arDate(parts.when, lang)}</bdi> <bdi dir="ltr">{parts.clock}</bdi> {adminText(lang, 'بتوقيت القاهرة')}
    </p>
  )
}
