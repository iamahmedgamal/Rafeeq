// تخزين الأهداف والإنجازات على الجهاز فقط + جدولة تذكيراتها
import {syncGroup} from './reminders'
const GK='rafeeq_life_goals_v2', AK='rafeeq_life_achv_v1', OLD='rafeeq_life_goals_v1'
const rd=(k,f)=>{try{const v=JSON.parse(localStorage.getItem(k));return v??f}catch{return f}}
const wr=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}}
export const dayKey=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
export const parseDay=k=>{const [y,m,d]=String(k).split('-').map(Number);return new Date(y,(m||1)-1,d||1)}
export const fmtDay=k=>{try{return parseDay(k).toLocaleDateString('ar-EG',{year:'numeric',month:'long',day:'numeric'})}catch{return k}}
export const loadAch=()=>rd(AK,[])
export const saveAch=a=>wr(AK,a)
export const loadGoals=()=>{
  const g=rd(GK,null);if(g)return g
  // ترحيل بيانات النسخة السابقة مرة واحدة
  const old=rd(OLD,[]);const ach=loadAch();const out=[]
  old.forEach(x=>{
    if(x.done)ach.unshift({id:'a_'+x.id,text:x.title,date:dayKey(x.completedAt?new Date(x.completedAt):new Date()),cat:x.category||'شخصي',fromGoal:true})
    else out.push({id:x.id,title:x.title,why:'',cat:x.category||'شخصي',due:x.due||'',steps:[],createdAt:x.createdAt||Date.now()})
  })
  if(old.length){saveAch(ach);wr(GK,out)}
  return out
}
export const saveGoals=g=>wr(GK,g)
export const addAchievement=(text,cat='شخصي',date=dayKey(),fromGoal=false)=>{const a=loadAch();a.unshift({id:'a_'+Date.now()+Math.random().toString(36).slice(2,5),text,date,cat,fromGoal});saveAch(a);return a}

// ذكريات النهاردة: إنجازات نفس اليوم والشهر في سنين فاتت
export const todaysAnniversaries=()=>{
  const t=new Date();return loadAch().map(a=>{const d=parseDay(a.date);return {...a,years:t.getFullYear()-d.getFullYear(),m:d.getMonth(),d:d.getDate()}}).filter(a=>a.years>0&&a.m===t.getMonth()&&a.d===t.getDate())
}

export function buildLifeItems(goals,ach,showNames){
  const items=[],now=new Date()
  goals.forEach(g=>{
    if(!g.due)return
    const d=parseDay(g.due)
    const eve=new Date(d);eve.setDate(eve.getDate()-1);eve.setHours(18,0,0,0)
    const day=new Date(d);day.setHours(9,0,0,0)
    items.push({key:`goal:${g.id}:e`,at:eve,title:'رفيق',body:showNames?`بكرة ميعاد هدفك: ${g.title}`:'بكرة ميعاد هدف حاطه. افتح رفيق.'})
    items.push({key:`goal:${g.id}:d`,at:day,title:'رفيق',body:showNames?`جه ميعاد هدفك: ${g.title}. حققته؟`:'جه ميعاد هدف حاطه. حققته؟'})
  })
  ach.forEach(a=>{
    const d=parseDay(a.date)
    for(let k=1;k<=3;k++){
      const at=new Date(d.getFullYear()+k,d.getMonth(),d.getDate(),9,0,0)
      if(at<=now)continue
      items.push({key:`anv:${a.id}:${k}`,at,title:'زي النهاردة من '+(k===1?'سنة':k===2?'سنتين':'3 سنين'),body:showNames?`كنت حققت: ${a.text}`:'كان عندك إنجاز في اليوم ده. افتح رفيق تفتكره.'})
    }
  })
  return items
}
export const syncLife=(goals,ach,on,showNames)=>syncGroup('life',on?buildLifeItems(goals,ach,showNames):[])
