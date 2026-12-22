import { useEffect, useRef, useState } from 'react'
import DateInput from './DateInput.jsx'

// Drop-in for a native datetime-local input: date as dd/mm/yyyy plus a time field. Value stays yyyy-mm-ddTHH:mm.
export default function DateTimeInput({ value, onChange, className = '', required, 'aria-label': ariaLabel, title }) {
  const [d0, t0] = String(value || '').split('T')
  const [time, setTime] = useState(t0 || '')
  // The date is read from `value` on every render; the time was read once, on the first one. A form that loads the
  // record after that first render therefore showed 09:00 over the real time, and the next edit saved 09:00 over it
  // without saying anything. The local echo stays for typing, and the field follows the prop when it names a
  // different value (22 Dec 2026).
  const lastValue = useRef(String(value || ''))
  useEffect(() => {
    const next = String(value || '')
    if (next === lastValue.current) return
    lastValue.current = next
    setTime(next.split('T')[1] || '')
  }, [value])
  const date = d0 || ''
  const emit = (nd, nt) => { const v = nd ? `${nd}T${nt || '09:00'}` : ''; onChange?.({ target: { value: v }, currentTarget: { value: v } }) }
  return <span className="flex min-w-0 items-center gap-2" role="group" aria-label={ariaLabel} title={title}>
    <DateInput className={className + ' min-w-0 flex-1'} required={required} aria-label={ariaLabel ? ariaLabel + ' - التاريخ' : undefined} value={date} onChange={e => emit(e.target.value, time)} />
    <input type="time" dir="ltr" required={required} aria-label={ariaLabel ? ariaLabel + ' - الوقت' : undefined} className={className + ' w-28 shrink-0'} value={time || (date ? '09:00' : '')} onChange={e => { setTime(e.target.value); if (date) emit(date, e.target.value) }} />
  </span>
}
