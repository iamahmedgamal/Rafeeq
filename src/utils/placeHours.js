// The hours field is absent on 478 of the 605 catalogue rows: the insurance list and the traffic-unit map publish no
// opening hours at all. Those rows used to render an empty line, and the sheet a sentence that stopped at a colon,
// which reads as a value we lost rather than a value nobody published. One helper decides what the three hours
// slots print, so the list row, the nearest card and the sheet cannot drift apart again.
export const HOURS_NOT_PUBLISHED='المواعيد مش منشورة في الدليل، اتصل قبل الزيارة'
export function placeHoursPublished(place){return !!String(place?.hours||'').trim()}
export function placeHoursText(place){return placeHoursPublished(place)?String(place.hours):HOURS_NOT_PUBLISHED}
