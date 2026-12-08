import { ENR_DATED_READS } from '../data/enrDatedReads.js'
import { isoToDmy } from './dateFormat.js'

// The recorded reads are a fixed sample, and the trains tab says which days it holds instead of
// calling them «earlier days»: a read from 22–24 November is not today's timetable.
const ENR_SAMPLE_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']

// The days the saved reads hold, in words, for the panel's label. Never dateless: a label that says
// nothing about its days is weaker than the «أيام سابقة» it replaced, and a span across a month or a
// year has no single month name to use.
export const enrSampleDays = (dates = ENR_DATED_READS?.dates) => {
  const days = Object.keys(dates || {}).sort()
  if (!days.length) return ''
  const dayOf = iso => Number(String(iso).slice(8, 10))
  const months = [...new Set(days.map(iso => String(iso).slice(5, 7)))]
  const years = [...new Set(days.map(iso => String(iso).slice(0, 4)))]
  const first = days[0], last = days[days.length - 1]
  const month = ENR_SAMPLE_MONTHS[Number(months[0]) - 1]
  if (months.length !== 1 || years.length !== 1 || !month) return `${isoToDmy(first)} – ${isoToDmy(last)}`
  return `${dayOf(first)}${dayOf(first) === dayOf(last) ? '' : `–${dayOf(last)}`} ${month} ${years[0]}`
}
