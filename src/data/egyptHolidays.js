import { HOLIDAYS_GENERATED, HOLIDAYS_GENERATED_LEFT_OUT } from './egyptHolidaysGenerated.js'

// Egypt official holidays, rest of 2026 and 2027. Prepared 28 نوفمبر 2026 (Africa/Cairo). Data only, not merged.
// Rules applied: only occasions listed in the official Labour Ministry decree 294/2025 AND dated by a major outlet.
// Left OUT on purpose (no official date yet, only astronomical estimates in the press): Eid al-Fitr, Arafat day + Eid al-Adha,
// Hijri New Year, Mawlid 2027. They are listed in LEFT_OUT so the UI can say "date announced later".
// Closure for a given day is confirmed by a cabinet decree shortly before the occasion (it can also move a midweek holiday
// to Thursday). Example of that pattern: cabinet.gov.eg news 2026/01/04 (Jan 7 2026 holiday decree). So closes is 'expected'.
// No central-bank source was read, so bank closure is NOT stated per entry; UI should not claim it.
export const HOLIDAYS_2026_REST = [] // Nov 28 to Dec 31 2026: no official public holiday (Almasry Alyoum 28 نوفمبر 2026).
export const HOLIDAYS_2027 = [
  { date: '2027-01-07', weekday: 'Thursday', name: 'عيد الميلاد المجيد', type: 'religious-fixed', closes: 'expected', cabinetDecreeNeeded: true },
  { date: '2027-01-25', weekday: 'Monday', name: 'عيد الشرطة وثورة 25 يناير', type: 'national', closes: 'expected', cabinetDecreeNeeded: true },
  { date: '2027-04-25', weekday: 'Sunday', name: 'عيد تحرير سيناء', type: 'national', closes: 'expected', cabinetDecreeNeeded: true },
  { date: '2027-05-01', weekday: 'Saturday', name: 'عيد العمال', type: 'national', closes: 'expected', cabinetDecreeNeeded: true, note: 'بيقع يوم سبت' },
  { date: '2027-05-03', weekday: 'Monday', name: 'شم النسيم', type: 'national', closes: 'expected', cabinetDecreeNeeded: true },
  { date: '2027-06-30', weekday: 'Wednesday', name: 'ثورة 30 يونيو', type: 'national', closes: 'expected', cabinetDecreeNeeded: true, note: 'ممكن يترحل لخميس بقرار مجلس الوزراء' },
  { date: '2027-07-23', weekday: 'Friday', name: 'ثورة 23 يوليو', type: 'national', closes: 'expected', cabinetDecreeNeeded: true, note: 'بيقع يوم جمعة' },
  { date: '2027-10-06', weekday: 'Wednesday', name: 'عيد القوات المسلحة', type: 'national', closes: 'expected', cabinetDecreeNeeded: true, note: 'ممكن يترحل لخميس بقرار مجلس الوزراء' },
]
// The national holidays the app reads, one list: the hand-made rows with their sources, then the generated
// fixed-date rows for the years after the hand-made table ends (src/data/egyptHolidaysGenerated.js, from
// scripts/gen-national-holidays.mjs). One list so the card, the daily line and the admin views cannot disagree
// about which year the table stops in.
export const HOLIDAYS_UPCOMING = [...HOLIDAYS_2026_REST, ...HOLIDAYS_2027, ...HOLIDAYS_GENERATED]

// The occasions that are never generated: they follow the sighting announcement, so a surface says «التاريخ
// بيتعلن» instead of showing a date nobody announced. The generated years add their own names here.
export const HOLIDAYS_LEFT_OUT = ['عيد الفطر 2027', 'وقفة عرفات وعيد الأضحى 2027', 'رأس السنة الهجرية 2027', 'المولد النبوي 2027', ...HOLIDAYS_GENERATED_LEFT_OUT]
export const HOLIDAYS_SOURCES = [
  'https://sis.gov.eg/ar/المركز-الإعلامي/الأخبار/ (قرار وزير العمل 294 لسنة 2025، نُشر 26 ديسمبر 2025، قائمة الإجازات بأجر كامل)',
  'https://www.almasryalyoum.com/news/details/4422551 (28 نوفمبر 2026)',
  'https://www.cairomubasher.com/256142 (25 نوفمبر 2026, تواريخ 2027 بالأيام)',
  'https://www.egypttelegraph.com/article/298476 (23 نوفمبر 2026)',
  'https://www.cabinet.gov.eg/News?NewsCategoryId=7 (مثال قرار إجازة 7 يناير 2026)',
]
