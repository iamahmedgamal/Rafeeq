const CLOCK = /\d{1,2}:\d{2}/
const NOT_A_TIME = /غير مؤكد|غير معلن|راجع/

// One sentence about the departure time on an intercity card. The sentence follows the value, not the
// date stamp: a ride count («18 رحلة»), an empty booking search or a «راجع الشركة» note is not a
// departure time, and printing it after «الموعد المسجّل» tells the reader the operator published a time
// it never published. The value itself is kept as it was read, sample date included.
export function scheduleLine(row) {
  const value = String(row?.schedule || '').trim()
  const verified = !!row?.scheduleVerifiedAt
  if (!value) return 'مفيش موعد مسجّل — راجع الشركة'
  if (CLOCK.test(value)) return `${verified ? 'الموعد المسجّل' : 'موعد غير مؤكد (اتأكد من الشركة)'}: ${value}`
  if (NOT_A_TIME.test(value)) return 'مفيش موعد مسجّل — راجع الشركة'
  return `مفيش موعد بالدقيقة، وموقع الشركة بيقول: ${value}`
}
