// The hours field is absent on 478 of the 605 catalogue rows: the insurance list and the traffic-unit map publish no
// opening hours at all. Those rows used to render an empty line, and the sheet a sentence that stopped at a colon,
// which reads as a value we lost rather than a value nobody published. One helper decides what the three hours
// slots print, so the list row, the nearest card and the sheet cannot drift apart again.
//
// The catalogue now records that absence in the row itself (HOURS_UNPUBLISHED), because an empty field and a field
// we checked and found unpublished are two different states. The row is what the validator reads, so the second
// state stops counting as a defect. The list still prints the short sentence: 478 rows each carrying a full
// explanation is noise in a list. The long sentence belongs to the sheet, where one office is open on screen.
import {latinDigits} from './digits.js'
export const HOURS_NOT_PUBLISHED='المواعيد مش منشورة رسميًا'
export const HOURS_UNPUBLISHED='غير معلنة في مصدر رسمي — تُراجع قبل الزيارة'
const rawHours=place=>String(place?.hours||'').trim()
export function placeHoursPublished(place){const h=rawHours(place);return !!h&&h!==HOURS_UNPUBLISHED}
export function placeHoursText(place){return placeHoursPublished(place)?String(place.hours):HOURS_NOT_PUBLISHED}
export function placeHoursDetailText(place){
  // Main, 10 Dec: the caveat came first with a colon before the hours, so on a narrow sheet the words «حالة تشغيل
  // حية:» landed right next to the weekday and read as «الخميس حية». The hours come first now and the caveat is its
  // own sentence: nothing sits between a day name and a word that could be mistaken for one.
  if(placeHoursPublished(place))return latinDigits(place.hours)+' — المواعيد من الدليل، مش حالة تشغيل حية.'
  return rawHours(place)===HOURS_UNPUBLISHED?HOURS_UNPUBLISHED:HOURS_NOT_PUBLISHED
}
