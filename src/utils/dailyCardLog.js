// سجل بطاقة اليوم: بنكتب صف واحد في اليوم اللي البطاقة بتظهر فيه فعلًا، والسجل ده هو المصدر الوحيد
// لقائمة «بطاقات الأيام اللي فاتت». مفيش حساب رجعي خالص، فمفيش تاريخ بيتعرض وإحنا مش متأكدين منه.
export const DAILY_CARD_LOG_KEY='rfq_daily_card_log'
export const DAILY_CARD_LOG_LIMIT=120

const dayPattern=/^\d{4}-\d{2}-\d{2}$/
const cairoDate=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'})

const defaultStore=()=>{try{return globalThis.localStorage||null}catch{return null}}
const cairoToday=now=>{
  const fields=Object.fromEntries(cairoDate.formatToParts(now).map(part=>[part.type,part.value]))
  return `${fields.year}-${fields.month}-${fields.day}`
}
const storedCard=card=>({
  id:String(card.id),
  title:String(card.title||''),
  body:String(card.body||''),
  source:String(card.source||''),
  attribution:String(card.attribution||''),
  kind:String(card.kind||''),
  palette:String(card.palette||'')
})

export function readDailyCardLog(storage=defaultStore()) {
  if(!storage)return []
  try{
    const rows=JSON.parse(storage.getItem(DAILY_CARD_LOG_KEY)||'[]')
    if(!Array.isArray(rows))return []
    return rows
      .filter(row=>row&&typeof row.day==='string'&&dayPattern.test(row.day)&&row.card&&typeof row.card.id==='string'&&row.card.id)
      .map(row=>({day:row.day,card:storedCard(row.card),at:typeof row.at==='string'?row.at:''}))
      .sort((a,b)=>a.day<b.day?1:a.day>b.day?-1:0)
  }catch{return []}
}

// أول كتابة لليوم هي اللي بتفضل: السجل بيحكي اللي المستخدم شافه أول مرة، مش آخر إعداد.
export function recordDailyCard(day,card,{storage=defaultStore(),now=Date.now()}={}) {
  const rows=readDailyCardLog(storage)
  if(!storage||!dayPattern.test(String(day||''))||!card||!card.id)return rows
  // يوم واحد بس بيتكتب: النهاردة. مفيش يوم فات بيتكتب بأثر رجعي، ومفيش يوم جاي قبل ما يحصل.
  if(day!==cairoToday(now))return rows
  if(rows.some(row=>row.day===day))return rows
  const next=[{day,card:storedCard(card),at:new Date(now).toISOString()},...rows]
    .sort((a,b)=>a.day<b.day?1:a.day>b.day?-1:0)
    .slice(0,DAILY_CARD_LOG_LIMIT)
  try{storage.setItem(DAILY_CARD_LOG_KEY,JSON.stringify(next))}catch{}
  return next
}

// الأيام اللي فاتت بس. النهاردة بيظهر في مكانه، فمش بيتكرر في القائمة.
export function dailyCardHistory(today,{storage=defaultStore(),days=14}={}) {
  if(!dayPattern.test(String(today||'')))return []
  return readDailyCardLog(storage).filter(row=>row.day<today).slice(0,days)
}
