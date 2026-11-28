import { useEffect, useState } from 'react'
import { isoToDmy, dmyToIso, maskDmy } from '../../utils/dateFormat'

// Drop-in for a native date input: always shows dd/mm/yyyy, keeps yyyy-mm-dd as the value.
export default function DateInput({ value, onChange, min, max, ...rest }) {
  const [text, setText] = useState(isoToDmy(value))
  useEffect(() => {
    if (value && dmyToIso(text) !== value) setText(isoToDmy(value))
    if (!value && dmyToIso(text)) setText('')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])
  return <input
    {...rest}
    type="text"
    inputMode="numeric"
    dir="ltr"
    autoComplete="off"
    placeholder="dd/mm/yyyy"
    maxLength={10}
    value={text}
    onChange={event => {
      const next = maskDmy(event.target.value)
      setText(next)
      const iso = dmyToIso(next)
      onChange?.({ target: { value: iso }, currentTarget: { value: iso } })
    }}
  />
}
