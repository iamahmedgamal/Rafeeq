export const REASONS = {
  minor: 'خطر على طفل',
  threat: 'تهديد أو ابتزاز',
  sexual: 'كلام أو طلب جنسي',
  harassment: 'إهانة أو تنمر',
  spam: 'إعلانات أو نصب',
  other: 'سبب تاني',
}

export const ACTIONS = {
  coins_grant: 'إدّى عملات', coins_take: 'خد عملات', boost_stop: 'وقّف ظهور مدفوع',
  report_dismiss: 'قفل بلاغ من غير إجراء',
  report_ban: 'قفل بلاغ بالحظر',
  report_remove: 'شال رد اتبلّغ عنه',
  user_edit: 'عدّل بيانات',
  avatar_remove: 'شال صورة بروفايل',
  user_suspend: 'وقّف حساب',
  user_restore: 'رجّع حساب',
  explore: 'غيّر ظهوره في Explore',
  warn: 'بعت تنبيه لحساب',
  device_signout: 'خرّج جهاز من حساب',
  user_signout: 'خرّج حساب من كل الأجهزة',
  unpublish: 'شال رد من صفحة',
  user_delete: 'مسح حساب',
  sender_pause: 'جهاز وقف أوتوماتيك',
  sender_unban: 'فك حظر عن حد بيبعت',
  settings: 'غيّر إعدادات التطبيق',
  notice_send: 'بعت إشعار',
  notice_remove: 'سحب إشعار',
  notice_plan: 'جدول إشعار',
  notice_cancel: 'لغى إشعار متجدول',
  held_inbox: 'وصّل رسالة بعد المراجعة',
  held_filtered: 'ودّى رسالة للمتفلتر',
  held_delete: 'مسح رسالة في المراجعة',
  held_ban: 'منع جهاز من المراجعة',
  streak: 'غيّر ستريك',
  poll_close: 'قفل استطلاع',
  poll_remove: 'مسح استطلاع',
  note_add: 'كتب ملاحظة',
  note_remove: 'مسح من الملاحظات',
  user_view: 'فتح صفحة حساب',
  crash_fixed: 'علّم عطل إنه اتصلح',
  crash_open: 'رجّع عطل',
  team_save: 'ضاف أو غيّر مشرف',
  team_remove: 'شال مشرف',
  avatar_set: 'غيّر صورة حساب',
  handle_take: 'سحب لينك من صاحبه',
  official_make: 'عمل حساب التطبيق',
  official_act: 'اتصرف باسم التطبيق',
  pic_keep: 'رجّع صورة بعد المراجعة',
  pic_remove: 'مسح صورة',
  support_answer: 'رد على رسالة دعم',
  support_close: 'قفل رسالة دعم',
  question_add: 'ضاف أسئلة',
  question_edit: 'عدّل سؤال',
  question_remove: 'مسح سؤال',
}

// The log stores short English keys; anything not listed is shown as it is.
const DETAILS = {
  reactionSet: 'إيموجي التفاعل', allowWords: 'الكلمات المسموحة', alertTo: 'مين بياخد إشعار الفريق', testStart: 'بداية الاختبار المقفول', appUrl: 'لينك زرار التطبيق', senderNote: 'سطر اللي بيبعت من الموقع', adBanner: 'كود بانر AdMob', adRewarded: 'كود إعلان المكافأة', refund: 'ورجّع العملات', giftItems: 'أسعار الهدايا', coinPacks: 'باقات العملات',
  ...REASONS, name: 'الاسم', prompt: 'السؤال', paused: 'الاستقبال', handle: 'اللينك', verified: 'العلامة', plus_until: 'Plus', notice: 'الإعلان', question: 'سؤال اليوم', blockWords: 'كلمات بتمنع', filterWords: 'كلمات للمتفلتر',
  'signups: on': 'فتح التسجيل', 'signups: off': 'قفل التسجيل', 'sending: on': 'فتح الإرسال', 'sending: off': 'قفل الإرسال', 'pictures: on': 'فتح رفع الصور', 'pictures: off': 'قفل رفع الصور',
  refused: 'حاول يبعت كلام ممنوع كذا مرة في يوم', reports: 'كذا حد بلّغ عنه', bio: 'النبذة', named_only: 'الأسئلة بالاسم بس', headline: 'الجملة الرئيسية', themes: 'ألوان الصفحات',
  updateText: 'رسالة التحديث', acts: 'التصرف باسم التطبيق', reservedNames: 'أسامي محجوزة', sexual: 'عُري', violent: 'عنف', hate: 'كراهية', ask: 'سأل', like: 'لايك', reply: 'رد', follow: 'متابعة', react: 'تفاعل', polls: 'استطلاع', note: 'ملاحظة', warning: 'تنبيه',
  1: 'بقى مقترح', 0: 'رجع عادي', '-1': 'اتخفى',
}
const SWITCHED = { likers: 'صاحب الرد يشوف مين عمل لايك', sentBox: 'الردود على أسئلتك', likesSort: 'الترتيب بالأكثر لايكات', notInterested: 'مش مهتم', filterLinks: 'فلتر اللينكات', filterNumbers: 'فلتر أرقام التليفونات', alertSupport: 'إشعار رسايل الدعم للفريق', alertReports: 'إشعار البلاغات للفريق', replyPush: 'إشعار الرد للي بيبعت من الموقع', appPrompt: 'زرار حمّل التطبيق', ads: 'الإعلانات', plusSale: 'بيع Plus', undo: 'إلغاء الرسالة بعد الإرسال', cards: 'كروت الأسئلة الجاهزة', selfAsk: 'اسأل نفسك', instagram: 'زرار إنستجرام', hiddenWords: 'الكلمات المخفية', weekly: 'ملخص الأسبوع', widget: 'الويدجت', appLock: 'قفل التطبيق بالبصمة', ratePrompt: 'طلب التقييم', promptLinks: 'لينكات بسؤال', randomAsk: 'سؤال لحد عشوائي', storyTemplates: 'قوالب الستوري', birthdays: 'عيد الميلاد', explore: 'Explore', likes: 'اللايكات', follows: 'المتابعة', daily: 'سؤال اليوم', voice: 'الرد بالصوت', streak: 'الستريك', streakAds: 'رجوع الستريك بإعلان', holdFlagged: 'مراجعة الشتيمة', badges: 'الأوسمة', polls: 'الاستطلاعات', support: 'رسايل الدعم', crashes: 'تقارير الأعطال', photoCheck: 'مراجعة الصور', gifts: 'الهدايا', boosts: 'الظهور المدفوع', visitors: 'عدد الزوار', invites: 'الدعوات', reactions: 'التفاعل بالإيموجي' }
const NUMBERS = { testGoal: 'عدد المختبرين', testDays: 'أيام الاختبار', handleDays: 'أيام تغيير اليوزرنيم', undoSeconds: 'ثواني إلغاء الرسالة', boostHour: 'سعر ساعة الظهور', boostMaxHours: 'أطول ظهور بالساعات', minAndroid: 'أقل نسخة أندرويد', maxMessage: 'أطول رسالة', autoStrikes: 'حد الكلام الممنوع', autoReporters: 'حد المبلّغين', sendsPerDay: 'رسايل الجهاز في اليوم', sendsPerHour: 'أسئلة الجهاز في الساعة', voiceSeconds: 'ثواني الرد الصوتي', streakMaxDays: 'أيام رجوع الستريك', plusFreezes: 'أيام حماية Plus', inviteFreezes: 'أيام حماية الدعوة', invitePlusDays: 'أيام Plus للدعوة', handleMin: 'أقصر يوزرنيم', handleMax: 'أطول يوزرنيم' }
const spoken = part => {
  const [, from, to] = part.match(/^(\d+) > (\d+)$/) || []
  if (to) return `من ${from} لـ${to}`
  if (Object.hasOwn(DETAILS, part)) return DETAILS[part]
  const [, key, value] = part.match(/^(\w+): (on|off|\d+)$/) || []
  if (SWITCHED[key]) return `${value === 'on' ? 'فتح' : 'قفل'} ${SWITCHED[key]}`
  return NUMBERS[key] ? `${NUMBERS[key]} بقى ${value}` : part
}
export const detail = text => text.split(', ').map(spoken).join('، ')

export const GIFTS = { rose: 'وردة', coffee: 'قهوة', star: 'نجمة', crown: 'تاج' }
export const MOVES = { gift: 'بعت هدية', boost: 'روّج رد', grant: 'خد من الإدارة', take: 'الإدارة خصمت', refund: 'رجعتله بعد وقف الظهور', buy: 'اشترى باقة' }
export const packLine = pack => `${pack.id} ${pack.coins}`
// The packs as typed, or null when a line is not a name and a number.
export function packs(text) {
  const rows = lines(text).map(line => line.match(/^([a-z0-9][a-z0-9_.]{1,39})\s+(\d{1,6})$/))
  const items = rows.every(Boolean) ? rows.map(([, id, coins]) => ({ id, coins: Number(coins) })) : null
  return items && items.length <= 8 && items.every(pack => pack.coins > 0 && pack.coins <= 100000) && new Set(items.map(pack => pack.id)).size === items.length ? items.sort((a, b) => a.coins - b.coins) : null
}

// What a moderator can be given, in the server's names.
export const PARTS = {
  numbers: ['الأرقام', 'الرئيسية والأرقام والاستخدام.'],
  people: ['الناس', 'يشوف الحسابات وبياناتها، ويعدّلها ويوقفها.'],
  content: ['المحتوى', 'الردود المنشورة والاستطلاعات وبنك الأسئلة.'],
  safety: ['الأمان', 'البلاغات والمراجعة والمحظورين. بيشوف كلام الرسايل المبلّغ عنها.'],
  support: ['الدعم', 'يرد على رسايل الناس.'],
  notices: ['الإشعارات', 'يبعت إشعارات للناس.'],
  app: ['التحكم', 'يفتح ويقفل المميزات، ويشوف الأعطال.'],
}

// Groups a notification can go to, in the server's names.
export const CROWDS = {
  away7: 'غايبين من أسبوع', away30: 'غايبين من شهر', new: 'سجّلوا آخر أسبوع', unanswered: 'عندهم رسايل ما ردوش عليها', silent: 'لسه ما وصلهمش رسايل',
  android: 'على تطبيق أندرويد', plus: 'مشتركين Plus', free: 'من غير Plus',
}

export const versionName = (code, names) => names.find(item => item.version === code)?.name || String(code)

export const THEMES = { yellow: ['أصفر', '#ffc815'], red: ['أحمر', '#ff6b4a'], green: ['أخضر', '#2dbe7e'], blue: ['أزرق', '#7db2ff'], pink: ['بمبي', '#ff9dc5'] }

// 'iPhone, Instagram' is how the server names a device: the phone, then the app the link was opened in.
const INSIDE = { Instagram: 'إنستجرام', Facebook: 'فيسبوك', Snapchat: 'سناب شات' }
export function openedIn(devices) {
  const sum = new Map()
  for (const { device, n } of devices) {
    const inside = device.split(', ')[1]
    const label = INSIDE[inside] || (device ? 'المتصفح' : 'مش معروف')
    sum.set(label, (sum.get(label) || 0) + n)
  }
  return [...sum].map(([label, n]) => ({ label, n })).sort((a, b) => b.n - a.n)
}
export const countries = rows => rows.map(row => ({ label: row.country ? country.of(row.country) : 'مش معروف', n: row.n }))

// Against the same length of time just before. With nothing before, a percentage would be made up.
export function change(now, before) {
  if (!before) return null
  const percent = Math.round(((now - before) / before) * 100)
  return { percent, way: percent > 0 ? 'up' : percent < 0 ? 'down' : 'same' }
}
export const percent = (part, all) => (all ? `${Math.round((part / all) * 100)}%` : '—')

export const csv = (fields, days) => ['\ufeff' + ['اليوم', ...fields.map(([, label]) => label)].join(','), ...days.map(day => [day.day, ...fields.map(([field]) => day[field])].join(','))].join('\r\n')

export const country = new Intl.DisplayNames(['ar'], { type: 'region' })
export const place = sender => [sender.city, sender.country && country.of(sender.country)].filter(Boolean).join('، ')

export const count = n => Number(n || 0).toLocaleString('ar-EG-u-nu-latn')

const relative = new Intl.RelativeTimeFormat('ar-EG-u-nu-latn', { numeric: 'auto' })
const day = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Cairo' })

const clock = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Cairo' })
export const when = at => (at ? clock.format(at * 1000) : '—')

// '2026-12-29' is already a Cairo day, so it is printed as it is and never shifted through a time zone.
const shortDay = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', timeZone: 'UTC' })
export const dayName = value => shortDay.format(new Date(`${value}T00:00:00Z`))

// '#people/3f2a…', '#people/3f2a…/devices', '#people?mona.s', '#log'. An unknown page falls back to the first one.
export function readPlace(hash, known) {
  const [, page, , id = '', , tab = '', , find = ''] = String(hash).match(/^#(\w+)(\/([\w-]+)(\/(\w+))?)?(\?(.*))?$/) || []
  let text = ''
  try { text = decodeURIComponent(find) } catch { /* a hand-typed address */ }
  return known.includes(page) ? { page, id, tab, find: text } : { page: known[0], id: '', tab: '', find: '' }
}
export const writePlace = ({ page, id, tab, find }) => `#${page}${id ? `/${id}${tab ? `/${tab}` : ''}` : ''}${find ? `?${encodeURIComponent(find)}` : ''}`

export const megabytes = bytes => (bytes / 1e6).toLocaleString('ar-EG-u-nu-latn', { maximumFractionDigits: 1 })
export const fullness = space => [['الصور', space.pictures], ['الحسابات والرسايل', space.data]].map(([name, used]) => ({ name, used, percent: Math.round((used / space.limit) * 100) }))

export const PLUS_DAYS = [[30, 'شهر'], [90, '3 شهور'], [365, 'سنة']]
// Time already given is never lost: a new period starts where the current one ends.
export const plusEnd = (current, days, now = Date.now()) => Math.max(current || 0, Math.floor(now / 1000)) + days * 86400

export const KINDS = { me: 'عن نفسك', memory: 'ذكريات', fun: 'خفيف', honest: 'بصراحة', opinion: 'رأيك', whatif: 'لو' }
// A pasted list: Arabic, a bar, English. `wrong` holds the numbers of the lines that cannot be used.
export function pairs(text) {
  const items = [], wrong = []
  String(text).split('\n').forEach((line, i) => {
    if (!line.trim()) return
    const parts = line.split('|').map(part => part.trim())
    if (parts.length === 2 && parts.every(part => part && [...part].length <= 140)) items.push({ ar: parts[0], en: parts[1] })
    else wrong.push(i + 1)
  })
  return { items, wrong }
}

// Of everyone who joined, how many were back k weeks later. Only weeks that are over for the whole group count.
export function returning(cohorts) {
  const list = []
  for (let k = 0; k < cohorts.length; k++) {
    const old = cohorts.filter(row => row.joined && row.weeks.length > k + 1)
    const joined = old.reduce((sum, row) => sum + row.joined, 0)
    if (joined) list.push({ week: k, share: Math.round((old.reduce((sum, row) => sum + row.weeks[k], 0) / joined) * 100) })
  }
  return list
}
export const hourName = hour => `${hour % 12 || 12} ${hour < 4 ? 'بالليل' : hour < 12 ? 'الصبح' : hour < 17 ? 'الضهر' : 'بالليل'}`

// '2026-12-30T20:00' as a Cairo clock reads it, in unix seconds, wherever the person sitting here is.
const parts = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Africa/Cairo', dateStyle: 'short', timeStyle: 'short' })
export const cairoClock = at => parts.format(at * 1000).replace(' ', 'T')
export function cairoTime(typed) {
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(typed)) return null
  const wall = Date.parse(`${typed}:00Z`) / 1000
  if (!Number.isFinite(wall)) return null
  return [wall - 7200, wall - 10800].find(at => cairoClock(at) === typed) ?? wall - 7200
}

// Where a notification leads. null is the list of notifications; undefined is something that is not a place in the app.
export function noticeLink(place, where = '') {
  if (place !== 'page' && place !== 'answer') return place || null
  const path = where.trim().replace(/^(https?:\/\/)?[^/\s]+\.(pages|workers)\.dev/i, '').replace(/^[/@]+/, '').replace(/[/?#].*$/, rest => (place === 'answer' ? rest.replace(/[?#].*$/, '') : '')).toLowerCase()
  if (place === 'page') return /^[a-z0-9][a-z0-9_.]{1,22}[a-z0-9]$/.test(path) ? `/${path}` : undefined
  const id = path.match(/^(?:a\/)?(\d{1,15})\/?$/)?.[1]
  return id ? `/a/${id}` : undefined
}

// '3 1.2' is how the Android app names its version: the build number, then the name people see.
export const version = app => { const [build, name] = String(app).split(' '); return name ? `${name} (${build})` : build }
export const STOP_DAYS = [[0, 'على طول'], [1, 'يوم'], [3, '3 أيام'], [7, 'أسبوع'], [30, 'شهر']]

// One word or phrase per line, blanks and repeats dropped.
export const lines = text => [...new Set(String(text).split('\n').map(line => line.trim()).filter(Boolean))]

// `at` is unix seconds, which is what TellMeToo's server stores.
export function ago(at, now = Date.now()) {
  const minutes = Math.max(0, Math.round((now / 1000 - at) / 60))
  if (minutes < 1) return 'دلوقتي'
  if (minutes < 60) return relative.format(-minutes, 'minute')
  if (minutes < 60 * 24) return relative.format(-Math.round(minutes / 60), 'hour')
  if (minutes < 60 * 24 * 14) return relative.format(-Math.round(minutes / 1440), 'day')
  return day.format(at * 1000)
}

export const within = (at, now = Date.now()) => { const minutes = Math.round((at - now / 1000) / 60); return minutes < 1 ? 'دلوقتي' : minutes < 60 ? relative.format(minutes, 'minute') : relative.format(Math.round(minutes / 60), 'hour') }

// A child at risk is read first, whatever arrived after it. Everything else keeps the server's order.
export const urgentFirst = items => [...items.filter(r => r.reason === 'minor'), ...items.filter(r => r.reason !== 'minor')]

export const merge = (items, extra = []) => [...items, ...extra.filter(item => !items.some(old => old.id === item.id))]

// Arabic is written many ways for the same word, so the search folds both sides the same way the server does.
export const fold = text => String(text ?? '').toLowerCase()
  .replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
  .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 0x660)).replace(/\s+/g, ' ').trim()

// Pages and settings are found here in the browser, with no call: every word typed has to appear somewhere in the row.
export function findPlaces(typed, pages, settings, tabs) {
  const words = fold(typed).split(' ').filter(Boolean)
  if (!words.length) return []
  const hit = text => { const t = fold(text); return words.every(word => t.includes(word)) }
  const tabName = id => tabs.find(([key]) => key === id)?.[1] || ''
  return [
    ...pages.filter(([, label]) => hit(label)).map(([id, label]) => ({ kind: 'page', id, label, about: 'صفحة' })),
    ...settings.filter(([key, label, about, tab]) => hit(`${label} ${about} ${tabName(tab)} ${key}`)).map(([key, label, about, tab]) => ({ kind: 'setting', id: `${tab}:${key || label}`, tab, label, about: `التحكم ← ${tabName(tab)}${about ? `. ${about}` : ''}` })),
  ].slice(0, 8)
}
