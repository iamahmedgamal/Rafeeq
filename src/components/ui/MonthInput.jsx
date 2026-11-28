import { useEffect, useState } from 'react'

// Drop-in for a native month input: always shows mm/yyyy, keeps yyyy-mm as the value.
const isoToMy = iso => { const m = /^(\d{4})-(\d{2})$/.exec(String(iso || '')); return m ? `${m[2]}/${m[1]}` : '' }
const myToIso = text => { const m = /^(\d{1,2})[/.\-](\d{4})$/.exec(String(text || '').trim()); if (!m) return ''; const mo = +m[1]; return mo >= 1 && mo <= 12 ? `${m[2]}-${String(mo).padStart(2, '0')}` : '' }
const maskMy = raw => { const d = String(raw || '').replace(/\D/g, '').slice(0, 6); return d.length <= 2 ? d : `${d.slice(0, 2)}/${d.slice(2)}` }

export default function MonthInput({ value, onChange, ...rest }) {
  const [text, setText] = useState(isoToMy(value))
  useEffect(() => {
    if (value && myToIso(text) !== value) setText(isoToMy(value))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])
  return <input
    {...rest}
    type="text"
    inputMode="numeric"
    dir="ltr"
    autoComplete="off"
    placeholder="mm/yyyy"
    maxLength={7}
    value={text}
    onChange={event => {
      const next = maskMy(event.target.value)
      setText(next)
      const iso = myToIso(next)
      if (iso) onChange?.({ target: { value: iso }, currentTarget: { value: iso } })
    }}
    onBlur={event => { rest.onBlur?.(event); if (!myToIso(text)) setText(isoToMy(value)) }}
  />
}
