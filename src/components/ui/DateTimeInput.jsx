import { useState } from 'react'
import DateInput from './DateInput.jsx'

// Drop-in for a native datetime-local input: date as dd/mm/yyyy plus a time field. Value stays yyyy-mm-ddTHH:mm.
export default function DateTimeInput({ value, onChange, className = '', required, 'aria-label': ariaLabel, title }) {
  const [d0, t0] = String(value || '').split('T')
  const [time, setTime] = useState(t0 || '')
  const date = d0 || ''
  const emit = (nd, nt) => { const v = nd ? `${nd}T${nt || '09:00'}` : ''; onChange?.({ target: { value: v }, currentTarget: { value: v } }) }
  return <span className="flex min-w-0 items-center gap-2" role="group" aria-label={ariaLabel} title={title}>
    <DateInput className={className + ' min-w-0 flex-1'} required={required} aria-label={ariaLabel ? ariaLabel + ' - التاريخ' : undefined} value={date} onChange={e => emit(e.target.value, time)} />
    <input type="time" dir="ltr" required={required} aria-label={ariaLabel ? ariaLabel + ' - الوقت' : undefined} className={className + ' w-28 shrink-0'} value={time || (date ? '09:00' : '')} onChange={e => { setTime(e.target.value); if (date) emit(date, e.target.value) }} />
  </span>
}
