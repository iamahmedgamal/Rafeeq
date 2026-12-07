import { BUILTIN } from '../../src/data/services.js'

const digits = value => value.replace(/[٠-٩]/g, digit => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
export const record = id => BUILTIN.find(row => row.id === id)
export function latestProvenanceDate(id) {
  const row = record(id)
  const text = JSON.stringify(row?.fieldProvenance || {})
  const dates = []
  for (const match of text.matchAll(/(\d{4})-(\d{2})-(\d{2})|(\d{1,2})[\/／](\d{1,2})[\/／](\d{4})/g)) {
    dates.push(match[1] ? `${match[1]}-${match[2]}-${match[3]}` : `${match[6]}-${match[5].padStart(2, '0')}-${match[4].padStart(2, '0')}`)
  }
  if (row?.feesReadAt) dates.push(row.feesReadAt)
  if (row?.stepsReadAt) dates.push(row.stepsReadAt)
  if (row?.checkedAt && (!row?.fieldProvenance || !dates.length)) dates.push(row.checkedAt)
  return dates.map(digits).sort().at(-1) || ''
}
