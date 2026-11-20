const dayMs=86400000
const cairoDate=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'})
const cairoOffset=new Intl.DateTimeFormat('en',{timeZone:'Africa/Cairo',timeZoneName:'longOffset'})
const dayString=day=>new Date(day*dayMs).toISOString().slice(0,10)
const ordinal=date=>Math.floor(Date.parse(date+'T00:00:00Z')/dayMs)
const hash=id=>[...id].reduce((value,c)=>(Math.imul(value,31)+c.charCodeAt(0))>>>0,5381)

export function cairoDay(now=Date.now()) {
  const fields=Object.fromEntries(cairoDate.formatToParts(now).map(part=>[part.type,part.value]))
  return `${fields.year}-${fields.month}-${fields.day}`
}

export function normalizeDailyCards(raw, templates) {
  const {pin='',from='',through='',hour=12,interval=1,notices=false}=raw||{}
  const valid=date=>/^\d{4}-\d{2}-\d{2}$/.test(date)&&Number.isFinite(ordinal(date))&&dayString(ordinal(date))===date
  if(typeof notices!=='boolean'||!Number.isInteger(hour)||hour<7||hour>21||![1,2,3,7].includes(interval)||
    (pin&&(!templates.some(row=>row.id===pin&&row.published)||!valid(from)||!valid(through)||ordinal(through)-ordinal(from)>30||from>through)))return null
  return {pin,from:pin?from:'',through:pin?through:'',hour,interval,notices}
}

export function dailyCardOn(config,day) {
  const rows=(config?.templates||[]).filter(row=>row.published)
    .sort((a,b)=>hash(a.id)-hash(b.id)||a.id.localeCompare(b.id))
  const index=ordinal(day)
  if(!rows.length||!Number.isFinite(index))return null
  const pin=config.daily
  if(pin?.pin&&day>=pin.from&&day<=pin.through){
    const match=rows.find(row=>row.id===pin.pin)
    if(match)return match
  }
  const rotated=dayIndex=>rows[((dayIndex%rows.length)+rows.length)%rows.length]
  const after=pin?.pin&&day>pin.through&&rotated(ordinal(pin.through)+1)?.id===pin.pin
  return rotated(index+(after?1:0))
}

export function dailyCardHistory(config,today,days=14) {
  return Array.from({length:days},(_,i)=>dayString(ordinal(today)-i))
    .map(day=>({day,card:dailyCardOn(config,day)})).filter(row=>row.card)
}

export function dailyCardReminders(config,now,isQuiet=()=>false) {
  if(!config?.daily?.notices)return []
  const {hour,interval}=config.daily
  const start=ordinal(cairoDay(now))
  return Array.from({length:7},(_,i)=>start+i).filter(day=>day%interval===0).flatMap(day=>{
    const date=dayString(day)
    const local=`${date}T${String(hour).padStart(2,'0')}:00:00`
    const offset=cairoOffset.formatToParts(new Date(local+'Z')).find(part=>part.type==='timeZoneName')?.value.slice(3)
    if(!/^[+-]\d\d:\d\d$/.test(offset||''))return []
    const at=new Date(local+offset)
    const card=dailyCardOn(config,date)
    if(!card||at.getTime()<=now+2000||isQuiet(at))return []
    return [{key:date,title:'بطاقة رفيق النهاردة',body:card.title,at,extra:{targetTab:'cards',cardId:card.id}}]
  })
}
