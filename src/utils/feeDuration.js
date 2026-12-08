// Duration tile text. A fee label's parenthetical is only a legacy duration hint for rows
// without structured fee state. A structured unconfirmed fee never feeds the duration tile;
// the explicit duration (estDuration, from the variant or a checked row) is used instead.
export function dynamicDuration(feeLabel, feeState, feeUnconfirmed, estDuration) {
  if (feeState === 'unconfirmed') return estDuration
  const m = String(feeLabel || '').match(/\(([^)]+)\)/)
  if (m) return feeUnconfirmed ? m[1] + ' (من مصدر قديم)' : m[1]
  return estDuration
}
