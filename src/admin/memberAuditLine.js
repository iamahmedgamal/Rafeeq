import {auditActionLabel} from '../utils/auditLabels.js'

// The label when the log has one, the raw action id when it does not. A row with an unknown action is still shown: a
// log that hides the rows it cannot name reads as a complete log and is not one (owner's decision, 23 Dec 2026).
export const memberAuditLine = (row, at) => {
  const action = String(row?.action || '').trim()
  if (!action) return at('من غير إجراء مسجّل')
  const label = auditActionLabel(action)
  return label === action || label.startsWith('عملية غير معروفة:') ? action : label
}
