// Landing download clicks: old exact "landing_download" and new "landing_download:<version>". Clicks, never installs.
export const isDownloadClick = p => typeof p === 'string' && (p === 'landing_download' || p.startsWith('landing_download:'))
export const DOWNLOAD_CLICK_LABEL = 'ضغط تحميل من الموقع'
export const DOWNLOAD_CLICK_NOTE = 'نقرات على زر التحميل، مش تنزيلات ولا تثبيتات. تسجيل زيارات الموقع وقف يوم 04/12، والنقرات بتتسجل بس لزائر عنده جلسة.'
