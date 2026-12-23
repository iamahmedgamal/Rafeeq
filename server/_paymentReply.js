import { createHash } from 'node:crypto'
import { fromFsDoc, isSafeId, partialUpdateWrite, toFsDoc, updateMaskQuery } from './_firebaseAdmin.js'
import { notifyOwnersOfProof } from './_paymentAlerts.js'
import { isReceiptImage, isReceiptPdf } from '../src/utils/receiptImage.js'

export async function submitPaymentReply({base,root,headers,uid,body,now=new Date().toISOString()}) {
  const {requestId,round,attachment=''}=body||{}
  const text=typeof body?.text==='string'?body.text.trim():''
  const fail=(status,error)=>({status,error})
  if(!isSafeId(requestId)||!isSafeId(round)||text.length>600||
      attachment&&!isReceiptImage(attachment)&&!isReceiptPdf(attachment)||!text&&!attachment){
    return fail(400,'اكتب رد لحد ٦٠٠ حرف أو ارفق صورة أو PDF صالح.')
  }
  const response=await fetch(`${base}/paymentRequests/${requestId}`,{headers})
  if(!response.ok)return fail(response.status===404?404:503,'الطلب مش متاح.')
  const raw=await response.json()
  const request=fromFsDoc(raw)
  if(request.uid!==uid||request.accountDeletedAt)return fail(404,'الطلب مش متاح.')
  const id=createHash('sha256').update(JSON.stringify([requestId,round])).digest('hex')
  const signature=createHash('sha256').update(JSON.stringify([text,attachment])).digest('hex')
  const replies=Array.isArray(request.replies)?request.replies:[]
  const previous=replies.find(reply=>reply.id===id)
  if(previous)return previous.signature===signature?{status:200,duplicate:true}:fail(409,'رد الجولة دي اتسجل بالفعل.')
  if(request.status!=='needs_info'||request.delivered||(request.infoRequestId||'legacy')!==round||replies.length>=10){
    return fail(409,'جولة الاستكمال دي مش مفتوحة. حدّث طلباتك وحاول تاني.')
  }
  const reply={id,signature,text,at:now,attachmentId:attachment?id:''}
  const writes=[
    partialUpdateWrite(raw.name,{status:'processing',replies:[...replies,reply],updatedAt:now},{updateTime:raw.updateTime}),
    partialUpdateWrite(`${root}/proAuditLogs/reply_${id}`,{action:'payment_reply',requestId,uid,ts:now},{exists:false})
  ]
  if(attachment)writes.push(partialUpdateWrite(`${root}/paymentReceipts/${id}`,{uid,requestId,data:attachment},{exists:false}))
  const commit=await fetch(base+':commit',{method:'POST',headers,body:JSON.stringify({writes})})
  if(commit.ok){
    // A member answering a completion request is news: the request moved to processing and only the owner can
    // finish it. Without this the answer sat until someone happened to open the dashboard.
    const alert=await notifyOwnersOfProof({base,projectId:String(root).split('/')[1],headers,requestId,round,kind:'reply',
      email:String(request.email||''),planLabel:String(request.plan||''),amount:request.amount,currency:request.currency})
    try{
      await fetch(`${base}/paymentRequests/${requestId}?${updateMaskQuery(['alertedCount','alertedAt'])}`,{
        method:'PATCH',headers,body:JSON.stringify({fields:toFsDoc({alertedCount:alert.notified,alertedAt:now})})
      })
    }catch{}
    return {status:200}
  }
  // The attachment is a data URL in one document, exactly like the receipt: a store that refuses it for its size must
  // not come back as "the request changed, resend" - that is a loop with no exit (23 Dec 2026).
  if(commit.status===400&&/maximum allowed size|too large|exceeds/i.test(String((await commit.json().catch(()=>({})))?.error?.message||''))){
    return fail(413,'المرفق أكبر من الحجم اللي بنقدر نحفظه. صغّر الصورة أو ارفع ملف أصغر وجرّب تاني.')
  }
  const latest=await fetch(`${base}/paymentRequests/${requestId}`,{headers})
  if(latest.ok&&fromFsDoc(await latest.json()).replies?.some(row=>row.id===id&&row.signature===signature)){
    return {status:200,duplicate:true}
  }
  return fail(409,'حالة الطلب اتغيرت. حدّث الطلب قبل إعادة الإرسال.')
}
