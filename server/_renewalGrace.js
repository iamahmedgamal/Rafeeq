import { createHash } from 'node:crypto'
import { fromFsDoc, isSafeId, partialUpdateWrite } from './_firebaseAdmin.js'
import { proProfileWrite } from './_communityProfile.js'
import { entitlementPolicy } from '../src/utils/entitlements.js'
import { cleanPaymentReference } from '../src/utils/receiptImage.js'
import { paymentCurrencyMatches } from './_paymentReview.js'

export async function grantRenewalGrace({base,root,headers,staff,body,now=Date.now()}) {
  const fail=(status,error)=>({status,error})
  const {requestId,verifiedReference,confirmedTransfer}=body||{}
  const reference=cleanPaymentReference(verifiedReference)
  if(staff.role!=='owner')return fail(403,'مهلة التجديد متاحة للمالك.')
  if(!isSafeId(requestId)||!reference||confirmedTransfer!==true)return fail(400,'راجع التحويل وسجّل مرجع العملية قبل منح المهلة.')
  const read=async path=>{
    const response=await fetch(base+'/'+path,{headers})
    if(response.status===404)return null
    if(!response.ok)throw new Error('renewal read failed')
    return response.json()
  }
  const [paymentRaw,policyRaw]=await Promise.all([read('paymentRequests/'+requestId),read('settings/entitlements')])
  const payment=fromFsDoc(paymentRaw||{})
  if(!isSafeId(payment.uid)||payment.isTest||payment.delivered||
      !['pending','processing','approved','needs_info'].includes(payment.status)||
      reference!==cleanPaymentReference(payment.txRef)||
      !paymentCurrencyMatches(payment)||!(Number(payment.amount)>0)){
    return fail(409,'الطلب مش مؤهل لمهلة التجديد.')
  }
  const referenceKey=createHash('sha256').update(JSON.stringify([payment.method,reference])).digest('hex')
  if(await read('confirmedPaymentReferences/'+referenceKey))return fail(409,'التحويل ده اتسوّى قبل كده.')
  const subRaw=await read('subscriptions/'+payment.uid)
  const sub=fromFsDoc(subRaw||{})
  const expiry=Date.parse(sub.expiresAt)
  const hours=entitlementPolicy(fromFsDoc(policyRaw||{})).renewalGraceHours
  const end=expiry+hours*3600_000
  if(!hours||sub.tier!=='pro'||sub.status!=='active'||!Number.isFinite(expiry)||
      expiry>now+3*86400_000||end<=now||sub.graceForExpiry===sub.expiresAt){
    return fail(409,'المهلة متاحة مرة واحدة للاشتراك اللي قرب ينتهي أو لسه منتهي.')
  }
  const graceUntil=new Date(end).toISOString()
  const at=new Date(now).toISOString()
  const profileWrite=await proProfileWrite({base,headers,name:`${root}/communityProfiles/${payment.uid}`,uid:payment.uid,isPro:true,proAppearanceUntil:graceUntil,now:at})
  const writes=[
    partialUpdateWrite(`${root}/confirmedPaymentReferences/${referenceKey}`,{requestId,at},{exists:false}),
    partialUpdateWrite(`${root}/renewalGraceReferences/${referenceKey}`,{requestId,at},{exists:false}),
    partialUpdateWrite(subRaw.name,{graceForExpiry:sub.expiresAt,graceUntil,graceRequestId:requestId},{updateTime:subRaw.updateTime}),
    partialUpdateWrite(paymentRaw.name,{renewalGraceUntil:graceUntil,updatedAt:at},{updateTime:paymentRaw.updateTime}),
    profileWrite,
    partialUpdateWrite(`${root}/proAuditLogs/grace_${requestId}`,{action:'renewal_grace',requestId,uid:payment.uid,by:staff.email,ts:at,graceUntil},{exists:false})
  ]
  const result=await fetch(base+':commit',{method:'POST',headers,body:JSON.stringify({writes})})
  return result.ok?{status:200,graceUntil,uid:payment.uid}:fail(409,'الطلب أو الاشتراك اتغير. حدّث الصفحة.')
}
