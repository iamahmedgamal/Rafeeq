import { deviceTimeZone, localDateKey, prayerInstant } from './prayerCalendar.js'
import { isUnsettledBoundary } from './hijriEgypt.js'
import { wt } from './worshipI18n.js'

const KAABA={lat:21.4225,lng:39.8262}

export function calcQiblaAngle(lat,lng){
  const r=d=>(d*Math.PI)/180
  const deg=rad=>(rad*180)/Math.PI
  const dLng=r(KAABA.lng-lng)
  const phi1=r(lat),phi2=r(KAABA.lat)
  const y=Math.sin(dLng)*Math.cos(phi2)
  const x=Math.cos(phi1)*Math.sin(phi2)-Math.sin(phi1)*Math.cos(phi2)*Math.cos(dLng)
  const brng=Math.round((deg(Math.atan2(y,x))+360)%360)
  const dirs=[wt("شمال"),wt("شمال شرق"),wt("شرق"),wt("جنوب شرق"),wt("جنوب"),wt("جنوب غرب"),wt("غرب"),wt("شمال غرب")]
  const dirLabel=dirs[Math.round(brng/45)%8]
  return{degrees:brng,dirLabel}
}

// Said on a day Egypt's announcement has not settled: the app must not assert Ramadan or Eid, and must
// not suggest a fast on a day that could be Eid. Wording is Ahmed's to approve before it ships.
export const HIJRI_EDGE_LINE='قد يكون اليوم أول الشهر أو آخره، راجع إعلان دار الإفتاء المصرية.'

export function getFastingReminder(hijriDateStr='',now=new Date(),timezone,opts={}){
  const parts=String(hijriDateStr||'').split('-').map(Number)
  const hDay=parts[0]||0,hMonth=parts[1]||0
  const wd=timezone?new Date(localDateKey(now,timezone)+'T12:00:00Z').getUTCDay():now.getDay() // 0=Sun, 1=Mon, 3=Wed, 4=Thu

  // A day no announcement settles could be the first of Ramadan, the last of it, Arafah or Eid. The app
  // says that much and nothing more: no Ramadan claim, no fast suggestion.
  const unresolved=opts?.unresolved===true
  // Unresolved days that matter are the ones near a month edge: the last day or two, the first two, and
  // the Ramadan and Dhul-Hijjah windows. A day in the middle of an unannounced month says nothing special.
  if(unresolved&&(isUnsettledBoundary(hijriDateStr)||hDay<=2||hDay>=28))
    return{title:wt("راجع إعلان دار الإفتاء"),detail:wt("بداية الشهر لم تُحسم بعد؛ تأكد من الإعلان قبل ما تقرر الصيام."),kind:'boundary'}
  // 28 Dec 2026: this line fired on EVERY day of Ramadan, because the condition was the month and not the day.
  // 29 Dec 2026 (main): it still fired on the FIRST day, telling a person who is already fasting that the month starts
  // tomorrow. The sentence belongs to the evening whose tomorrow is 1 Ramadan, and that is a fact about the caller, not
  // about the date it hands in: `opts.about === 'tomorrow'` says "this date is the one the notice is about". Without it
  // the date is the day the person is living, and the first of Ramadan gets the month's own line.
  if(hMonth===9&&hDay===1){
    if(opts?.about==='tomorrow')return{title:wt("بكرة أول يوم رمضان"),detail:wt("جهّز سحورك، وتقبل الله صيامكم وقيامكم."),kind:'ramadan'}
    return{title:wt("شهر رمضان المبارك"),detail:wt("تقبل الله صيامك وقيامك."),kind:'ramadan'}
  }
  // Arafah only on a day Egypt's own announcement resolves: a fast on the wrong day is harmless, a fast on
  // Eid is a sin, and an unresolved Dhul-Hijjah day could be either.
  if(hMonth===12&&hDay===9&&!unresolved)return{title:wt("صيام يوم عرفة"),detail:wt("يكفّر سنة قبله وسنة بعده بإذن الله."),kind:'arafah'}
  // Eid days never carry a fasting suggestion: the first two of Shawwal (three while unresolved, since two
  // days of disagreement would otherwise leave a could-be-Eid day uncovered), and 10-13 of Dhul-Hijjah.
  if((hMonth===12&&hDay>=10&&hDay<=13)||(hMonth===10&&hDay>=1&&(hDay<=2||(unresolved&&hDay<=3))))return null
  // «تاسوعاء أو الحادي عشر» was shortened on the site to «الحادي عشر» alone; both are recommended with Ashura, and
  // dropping one of them is a claim about the Sunnah the page has no business making (main, 28 Dec 2026).
  if(hMonth===1&&hDay===10)return{title:wt("صيام يوم عاشوراء"),detail:wt("يكفّر السنة الماضية، ويُستحب صيام تاسوعاء أو الحادي عشر معه."),kind:'ashura'}
  if(hMonth===1&&hDay===9)return{title:wt("تاسوعاء (وغدًا عاشوراء)"),detail:wt("فرصة لصيام يومي تاسوعاء وعاشوراء."),kind:'ashura'}
  if([13,14,15].includes(hDay))return{title:wt("الأيام البيض (يوم {day} من الشهر الهجري)", {day: (hDay)}),detail:wt("صيام ثلاثة أيام من كل شهر كصيام الدهر."),kind:'white'}
  if(hDay===12)return{title:wt("غدًا بداية الأيام البيض (يوم 13 من الشهر الهجري)"),detail:wt("ذكّر نفسك بصيام 13 و14 و15 من الشهر الهجري."),kind:'white'}
  if(wd===0||wd===3)return{title:wd===0?wt("صيام غدًا الاثنين"):wt("صيام غدًا الخميس"),detail:wt("سُنة مستحبة — انوِ الصيام قبل الفجر."),kind:'sunnah',tomorrow:true}
  return null
}

// What the card says about a day the person is living, as opposed to what a message says the night before.
// Muse's 19 Dec decision stands for messages: one fast must not produce three of them in the same evening, so
// getFastingReminder says nothing on a Monday or a Thursday. The card still has to answer the morning question —
// a person opening the app on a Monday should know the day is a fast without having to remember last night's
// notice — so the day itself gets its own line here, and only here.
export function fastingForDay(hijriDateStr='',now=new Date(),timezone,opts={}){
  // Ramadan first, and about the day the person is living: a day in Ramadan is a fast whatever else falls on it, and
  // the card used to print «بكرة أول يوم رمضان» on all thirty of them. A day nobody has settled still speaks about the
  // announcement instead, so that check stays ahead of this one.
  const ramadanDay=String(hijriDateStr||'').split('-').map(Number)
  const rDay=ramadanDay[0]||0,rMonth=ramadanDay[1]||0
  if(rMonth===9&&opts?.unresolved!==true)return{title:rDay===1?wt("أول يوم رمضان"):wt("اليوم {day} من رمضان",{day:rDay}),detail:wt("تقبل الله صيامك وقيامك."),kind:'ramadan',today:true}
  const settled=getFastingReminder(hijriDateStr,now,timezone,opts)
  if(settled)return settled
  // An unresolved day could be Eid: no fast suggestion on a day nobody has settled.
  if(opts?.unresolved===true)return null
  const parts=String(hijriDateStr||'').split('-').map(Number)
  const hDay=parts[0]||0,hMonth=parts[1]||0
  // Eid days never carry a fasting suggestion, whatever the weekday.
  if((hMonth===12&&hDay>=10&&hDay<=13)||(hMonth===10&&hDay>=1&&hDay<=2))return null
  const wd=timezone?new Date(localDateKey(now,timezone)+'T12:00:00Z').getUTCDay():now.getDay()
  if(wd!==1&&wd!==4)return null
  return{title:wt("صيام اليوم"),detail:wt("سُنة مستحبة — انوِ الصيام قبل الفجر."),kind:'sunnah',today:true}
}

const PRAYER_LIST=[
  ['Fajr','الفجر'],
  ['Dhuhr','الظهر'],
  ['Asr','العصر'],
  ['Maghrib','المغرب'],
  ['Isha','العشاء']
]

function parseMins(hhmm){
  const m=String(hhmm||'').match(/(\d{1,2}):(\d{2})/)
  if(!m)return null
  const hours = Number(m[1]), minutes = Number(m[2])
  return hours < 24 && minutes < 60 ? hours * 60 + minutes : null
}

export function getNextPrayer(timings,now=new Date(),tomorrowTimings=timings){
  if(!timings)return null
  const cur=now.getHours()*60+now.getMinutes()
  for(const [k,label] of PRAYER_LIST){
    const pm=parseMins(timings[k])
    if(pm!==null&&pm>cur)return{key:k,label:wt(label),time:timings[k],minsLeft:pm-cur}
  }
  const fajr=parseMins(tomorrowTimings?.Fajr)
  if(fajr!==null)return{key:'Fajr',label:wt("الفجر"),time:tomorrowTimings.Fajr,minsLeft:(24*60-cur)+fajr}
  return null
}

export function formatDateKey(d=new Date()){
  const y=d.getFullYear(),m=String(d.getMonth()+1).padStart(2,'0'),day=String(d.getDate()).padStart(2,'0')
  return `${y}-${m}-${day}`
}

export function getMonthPrayerCalendar(log={},year,month){
  const first=new Date(year,month,1)
  const daysInMonth=new Date(year,month+1,0).getDate()
  const cells=[]
  for(let d=1;d<=daysInMonth;d++){
    const key=`${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`
    const dayObj=log[key]||{}
    const done=PRAYER_LIST.filter(([k])=>!!dayObj[k]).length
    cells.push({day:d,key,done,total:5})
  }
  return{startWeekday:first.getDay(),cells}
}

export function getPrayerIntervalProgress(timings, now = new Date(), tomorrowTimings = timings) {
  if (!timings) return null
  const cur = now.getHours() * 60 + now.getMinutes()
  const mins = PRAYER_LIST.map(([k, label]) => ({ k, label, m: parseMins(timings[k]) })).filter(x => x.m !== null)
  if (!mins.length) return null
  let nextIdx = mins.findIndex(x => x.m > cur)
  let prev, next, elapsed, total
  if (nextIdx === -1) {
    prev = mins[mins.length - 1]
    const fajr = parseMins(tomorrowTimings?.Fajr)
    if (fajr === null) return null
    next = { k: 'Fajr', label: wt("الفجر"), m: fajr }
    elapsed = cur - prev.m
    total = (1440 - prev.m) + next.m
  } else if (nextIdx === 0) {
    prev = mins[mins.length - 1]
    next = mins[0]
    elapsed = (1440 - prev.m) + cur
    total = (1440 - prev.m) + next.m
  } else {
    prev = mins[nextIdx - 1]
    next = mins[nextIdx]
    elapsed = cur - prev.m
    total = next.m - prev.m
  }
  const pct = total > 0 ? Math.max(0, Math.min(100, Math.round((elapsed / total) * 100))) : 0
  const minsLeft = Math.max(0, total - elapsed)
  const urgencyColor = pct >= 85 ? '#DC2626' : pct >= 65 ? '#EA580C' : pct >= 40 ? '#F59E0B' : '#10B981'
  return { prevLabel: prev.label, nextLabel: next.label, nextKey: next.k, nextTime: nextIdx === -1 ? tomorrowTimings.Fajr : timings[next.k], minsLeft, pct, urgencyColor }
}


export function getDatedPrayerState(snapshot, calendar, now = new Date()) {
  const days = new Map()
  const timezone = snapshot?.timezone || calendar?.find?.(day => day?.timezone)?.timezone || deviceTimeZone()
  const todayKey = localDateKey(now, timezone)
  const date = Date.parse(`${todayKey}T00:00:00Z`)
  const nearbyKeys = [-1, 0, 1].map(offset => new Date(date + offset * 86400000).toISOString().slice(0, 10))
  if (Array.isArray(calendar)) {
    for (const day of calendar) {
      if (day?.timings && nearbyKeys.includes(day.dateKey)) days.set(day.dateKey, day)
    }
  }
  if (snapshot?.timings && nearbyKeys.includes(snapshot.dateKey)) days.set(snapshot.dateKey, snapshot)

  const prayers = [...days.values()].flatMap(day => PRAYER_LIST.map(([key, label]) => ({
    key, label, dateKey: day.dateKey, time: day.timings[key],
    at: prayerInstant(day.dateKey, day.timings[key], day.timezone || timezone)
  }))).filter(prayer => prayer.at).sort((a, b) => a.at - b.at)
  const upcoming = prayers.find(prayer => prayer.at > now)
  const previous = prayers.filter(prayer => prayer.at <= now).pop()
  const next = upcoming ? { ...upcoming, minsLeft: Math.ceil((upcoming.at - now) / 60000) } : null
  const pct = next && previous ? Math.round(100 * (now - previous.at) / (next.at - previous.at)) : null
  const urgencyColor = pct >= 85 ? '#DC2626' : pct >= 65 ? '#EA580C' : pct >= 40 ? '#F59E0B' : '#10B981'
  return {
    todayKey, timezone, today: days.get(todayKey), next,
    progress: pct === null ? null : { nextLabel: next.label, minsLeft: next.minsLeft, pct, urgencyColor }
  }
}

// The day a next prayer falls on, for the home card. Empty when it is today, «غدًا» when it is tomorrow, and the
// weekday otherwise: the card used to carry no day at all and an unrelated fasting pill sat where a day label reads.
const AR_WEEKDAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
const EN_WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
export function prayerDayLabel(dateKey, todayKey, lang = 'ar') {
  if (!dateKey || !todayKey || dateKey === todayKey) return ''
  const day = new Date(dateKey + 'T00:00:00Z')
  const now = new Date(todayKey + 'T00:00:00Z')
  if (Number.isNaN(day.getTime()) || Number.isNaN(now.getTime())) return ''
  const diff = Math.round((day - now) / 86400000)
  if (diff === 1) return lang === 'en' ? 'tomorrow' : wt("غدًا")
  const names = lang === 'en' ? EN_WEEKDAYS : AR_WEEKDAYS
  return names[day.getUTCDay()] || ''
}
