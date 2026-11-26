import {validLocalGold} from './localGoldPreparation.js'
export const cairoDay=ms=>new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(ms))
export function dailyGoldBrief(snapshot,now=Date.now()){
 if(!validLocalGold(snapshot,now))return null
 const row=snapshot.rows.find(row=>row.slug==='gold-21k'),quote=row?.sellers.find(s=>s.name==='iSagha')
 if(!quote||cairoDay(Date.parse(row.observedAt))!==cairoDay(now)||now-Date.parse(row.observedAt)>10800000)return null
 return {title:'الدهب النهارده',body:`عيار21: ${quote.sell.toLocaleString('ar-EG-u-nu-latn',{maximumFractionDigits:2})} ج.م للجرام، بيع للمشتري من غير مصنعية. آي صاغة عبر دليلك.`,day:cairoDay(now),observedAt:row.observedAt,data:{targetTab:'abroad',kind:'daily_gold'},ttlSeconds:3600}
}
export const PRICE_DISCOVERY_DRAFT={title:'الدهب والدولار في رفيق',body:'اعرف أسعار الدهب والعملات الاسترشادية من قسم السفر والعملات والدهب. وفعّل ملخص الدهب اليومي لو حابب.',targetTab:'abroad'}
