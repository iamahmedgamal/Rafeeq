import {fetchPublicPage} from './_publicPage.js'
// Fixed, public, unauthenticated entry pages only. No caller URL or paid provider.
export const SOURCE_HEALTH_TARGETS=Object.freeze([
 {id:'digital_egypt',label:'بوابة مصر الرقمية',url:'https://digital.gov.eg/'},
 {id:'moi_egypt',label:'وزارة الداخلية',url:'https://moi.gov.eg/'},
 {id:'cairo_governorate',label:'محافظة القاهرة',url:'https://www.cairo.gov.eg/'}
])
export async function probePublicSources({reader=fetchPublicPage,now=()=>new Date().toISOString()}={}){
 const results=await Promise.all(SOURCE_HEALTH_TARGETS.map(async target=>{
  try{
   const page=await reader(target.url,{timeoutMs:6000})
   // A challenge, placeholder or a successful HTTP status is not evidence of usable source content.
   const text=String(page?.text||'').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,' ').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,' ').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim()
   const challenge=/captcha|just a moment|verify (?:you are|that you)|access denied|checking your browser|enable javascript|cloudflare|service unavailable|page not found|404 not found/i.test(text)
   const url=new URL(page.url),expected=new URL(target.url)
   // Redirects to another domain can be legitimate but need review, never reported as healthy.
   const sameHost=url.hostname.replace(/^www\./,'')===expected.hostname.replace(/^www\./,'')
   return {...target,status:challenge?'challenge':!sameHost?'redirect_review':text.length<120?'unverified_content':'reachable',checkedAt:now()}
  }catch{return {...target,status:'unavailable',checkedAt:now()}}
 }))
 return {results,summary:{checked:results.length,reachable:results.filter(x=>x.status==='reachable').length,note:'فحص يدوي لثلاث صفحات عامة ثابتة، مش كل الروابط ولا واجهات Firebase أو الدفع أو الإشعارات. وصول الصفحة مش تحقق من صحة البيانات أو الرسوم أو شروط إعادة استخدامها. المنع أو التحدي أو الحجم الكبير أو انتهاء المهلة يظهر كغير متاح أو يحتاج مراجعة، مش عطل مؤكد بالموقع.'}}
}
