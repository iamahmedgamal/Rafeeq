import { useEffect, useId, useState } from 'react'
import { isoToDmy, dmyToIso, maskDmy, dateFieldError } from '../../utils/dateFormat'

// Drop-in for a native date input: always shows dd/mm/yyyy, keeps yyyy-mm-dd as the value. It stays a text field on
// purpose - a native date input follows the phone locale, and the app reads dates day first in Latin digits.
// 8 Dec (Ahmed): it now checks what was typed instead of holding anything. A day that cannot exist (99/99/9999,
// 31/02) or one outside the caller's min/max is flagged on the field and said in words under it, and the hint reads
// «يوم/شهر/سنة» instead of a Latin placeholder inside an Arabic form.
export default function DateInput({ value, onChange, min, max, className = '', ...rest }) {
  const [text, setText] = useState(isoToDmy(value))
  const errorId = useId()
  useEffect(() => {
    if (value && dmyToIso(text) !== value) setText(isoToDmy(value))
    if (!value && dmyToIso(text)) setText('')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])
  const error = dateFieldError(text, { min, max })
  return <>
    <input
      {...rest}
      type="text"
      inputMode="numeric"
      dir="ltr"
      autoComplete="off"
      placeholder="يوم/شهر/سنة"
      maxLength={10}
      value={text}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? errorId : undefined}
      className={error ? `${className} border-rose-500 ring-1 ring-rose-500`.trim() : className}
      onChange={event => {
        const next = maskDmy(event.target.value)
        setText(next)
        const iso = dmyToIso(next)
        onChange?.({ target: { value: iso }, currentTarget: { value: iso } })
      }}
    />
    {error && <span id={errorId} role="alert" className="mt-1 block text-xs font-bold text-rose-600">{error}</span>}
  </>
}
