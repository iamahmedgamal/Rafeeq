import { useState } from 'react'
import DatePicker from './DatePicker.jsx'

// A date field a person picks instead of types. It keeps the props and the value shape of the typed field it
// replaces - dd/mm/yyyy on screen, yyyy-mm-dd as the value, the same onChange event shape - so every caller that
// imported it keeps working, and the day now comes from the app's own month grid instead of a numeric keypad.
export default function DateInput({ value = '', onChange, min = '', max = '', className = '', required, disabled, id, title, lang = 'ar', 'aria-label': ariaLabel, ...rest }) {
  const emit = iso => onChange?.({ target: { value: iso }, currentTarget: { value: iso } })
  // The rest of the props a typed field took (placeholder, maxLength, inputMode, name) have no meaning on a picker
  // button; they are accepted and dropped so a caller can switch to this component without editing its call site.
  void rest
  return <DatePicker value={value || ''} onChange={emit} min={min} max={max} lang={lang}
    label={ariaLabel || 'التاريخ'} className={className} disabled={disabled} id={id} title={title} required={required} />
}
