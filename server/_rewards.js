import {bestAnswerPolicy,validBestAnswerPolicy} from '../src/utils/bestAnswerPolicy.js'
import { leaderboardPage } from './_leaderboard.js'
import { isValidHttpsUrl } from '../src/utils/dataValidation.js'
import { createHash, randomUUID } from 'node:crypto'
import { requireStaff } from './_auth.js'
import { fromFsDoc, isSafeId, partialUpdateWrite } from './_firebaseAdmin.js'
import { cosmeticTargets, rewardInSeason } from '../src/utils/cosmetics.js'

export const QUALIFIED_POINTS = Object.freeze({ usefulPost:10, bestAnswer:15, radarApproved:25, qualifiedLike:1, correctReport:10, recipientDailyLikes:5 })
export function qualifiedRules(input) {
  return Object.fromEntries(Object.entries(QUALIFIED_POINTS).map(([key, fallback])=>{
    const value=input?.[key]
    return [key,Number.isInteger(value)&&value>=0&&value<=100?value:fallback]
  }))
}
const hash=value=>createHash('sha256').update(value).digest('hex')
const counter=(name,fields,values)=>{
  const write=partialUpdateWrite(name,fields)
  write.updateTransforms=Object.entries(values).map(([fieldPath,value])=>({fieldPath,increment:{integerValue:String(value)}}))
  return write
}
export const awardKey=(kind,reference)=>hash(JSON.stringify([kind,reference]))
export const cairoPeriod=(now=new Date())=>{
  const formatted=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now)
  return ['year','month','day'].map(key=>formatted.find(part=>part.type===key).value).join('-')
}

export function qualifiedAwardWrites({root,kind,reference,uid,actor,points,at}) {
  if(!isSafeId(uid)||uid===actor||!Number.isInteger(points)||points<=0||!Object.hasOwn(QUALIFIED_POINTS,kind))return []
  const month=cairoPeriod(new Date(at)).slice(0,7)
  return [
    partialUpdateWrite(`${root}/qualifiedAwards/${awardKey(kind,reference)}`,{kind,reference,uid,actor,points,at},{exists:false}),
    counter(`${root}/pointsBalances/${uid}`,{uid},{reputationXp:points,balance:points}),
    counter(`${root}/pointsMonths/${month}/members/${uid}`,{uid},{reputationXp:points})
  ]
}

export function redemptionWrites({root,uid,balance,reward,grant,requestId,now}) {
  const credits=fromFsDoc(balance||{}).balance||0
  const rules=fromFsDoc(reward||{})
  const current=fromFsDoc(grant||{})
  if(!rules.enabled||!normalizeReward(rules)||!rewardInSeason(rules,now))return {error:'المكافأة مش متاحة.'}
  if(Date.parse(current.expiresAt)>now)return {error:'المكافأة مفعّلة بالفعل.'}
  if(credits<rules.cost)return {error:'الرصيد غير كافي.'}
  if((fromFsDoc(balance||{}).reputationXp||0)<rules.minXp)return {error:'المكافأة تحتاج سمعة أعلى.'}
  if((rules.stock>0&&(rules.redeemed||0)>=rules.stock)||(current.redeemed||0)>=rules.perUser)return {error:'تم الوصول لحد الاستبدال.'}
  if(!balance?.updateTime||!reward?.updateTime)return {error:'تعذر تأكيد الرصيد أو المكافأة.'}
  const id=hash(uid+'|'+requestId)
  const expiresAt=new Date(now+rules.days*86400000).toISOString()
  const at=new Date(now).toISOString()
  const rewardId=reward.name.split('/').at(-1)
  const writes=[
    partialUpdateWrite(balance.name,{balance:credits-rules.cost,uid},{updateTime:balance.updateTime}),
    partialUpdateWrite(reward.name,{redeemed:(rules.redeemed||0)+1},{updateTime:reward.updateTime}),
    partialUpdateWrite(`${root}/rewardGrants/${uid}/items/${rewardId}`,{kind:rules.kind,target:rules.target,expiresAt,redeemed:(current.redeemed||0)+1},grant?{updateTime:grant.updateTime}:{exists:false}),
    partialUpdateWrite(`${root}/rewardRedemptions/${id}`,{uid,rewardId,cost:rules.cost,at,expiresAt},{exists:false})
  ]
  return {writes,expiresAt}
}

export function normalizeReward(value) {
  const title=typeof value?.title==='string'?value.title.trim().slice(0,80):''
  const targets=cosmeticTargets(value?.kind).map(row=>row.id)
  const bounds={cost:[1,100000],days:[1,365],stock:[0,100000],perUser:[1,30],minXp:[0,1000000]}
  if(!title||!targets.includes(value.target)||Object.entries(bounds).some(([key,[min,max]])=>!Number.isInteger(value[key])||value[key]<min||value[key]>max))return null
  const seasonStart=value.seasonStart||'',seasonEnd=value.seasonEnd||''
  const validDate = date => !date || typeof date==='string' && /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0,10)===date
  if(!validDate(seasonStart)||!validDate(seasonEnd)||(seasonStart&&seasonEnd&&seasonStart>seasonEnd))return null
  return { seasonStart,seasonEnd,title,titleEn:typeof value.titleEn==='string'?value.titleEn.trim().slice(0,80):'',kind:value.kind,target:value.target,enabled:value.enabled===true,...Object.fromEntries(Object.keys(bounds).map(key=>[key,value[key]])) }
}

// Public quote is tied to the normalized terms, not the redeemed counter; CAS below still protects stock and balance.
export const rewardQuoteRevision=value=>{const terms=normalizeReward(value);return terms?hash(JSON.stringify(terms)):null}

export const rewardRevisionMatches=(body,current)=>!Object.hasOwn(body,'expectedRevision')||body.expectedRevision===(current?.updateTime||null)

export async function handleRewards({req,res,action,user,base,root,headers,now,secret}) {
  const error=(code,message)=>res.status(code).json({error:message})
  const read=async path=>{
    const response=await fetch(base+'/'+path,{headers})
    if(response.status===404)return null
    if(!response.ok)throw Object.assign(new Error('Firestore read unavailable'),{source:'firestore',operation:'read',collection:path.split('/')[0],upstreamStatus:response.status})
    return response.json()
  }
  const commit=async writes=>(await fetch(base+':commit',{method:'POST',headers,body:JSON.stringify({writes})})).ok
  const query=async(parent,collection,order,limit)=>{
    const response=await fetch(base+parent+':runQuery',{method:'POST',headers,body:JSON.stringify({structuredQuery:{
      from:[{collectionId:collection}],orderBy:[{field:{fieldPath:order},direction:'DESCENDING'}],limit
    }})})
    if(!response.ok)throw Object.assign(new Error('Firestore query unavailable'),{source:'firestore',operation:'query',collection,upstreamStatus:response.status})
    return (await response.json()).filter(row=>row.document).map(row=>({id:row.document.name.split('/').at(-1),...fromFsDoc(row.document),revision:row.document.updateTime}))
  }
  if(action==='points_board'){
    const month=req.body?.period==='all'?'':cairoPeriod(new Date(now)).slice(0,7)
    const result=await leaderboardPage({base,root,headers,uid:user.uid,month,secret,cursor:req.body?.cursor,now})
    return result.error?error(400,result.error):res.status(200).json({ok:true,...result})
  }
  if(action==='points_visibility'){
    // A toggle that did not land must not answer 200: the person comes back to the leaderboard and finds their name
    // still hidden (or still shown) with nothing telling them the switch did not take. The write's own answer decides,
    // and the sentence says what did not happen and what to do.
    if(!await commit([partialUpdateWrite(`${root}/leaderboardPreferences/${user.uid}`,{visible:req.body?.visible===true})])){
      return error(503,'إعداد الظهور في الترتيب ما اتحفظش. جرّب تاني بعد شوية.')
    }
    return res.status(200).json({ok:true})
  }
  if(action==='points_store'){
    const [catalog,balance,prefs]=await Promise.all([query('','rewardsCatalog','updatedAt',100),read('pointsBalances/'+user.uid),read('leaderboardPreferences/'+user.uid)])
    const data=fromFsDoc(balance||{})
    return res.status(200).json({ok:true,rewards:catalog.filter(row=>row.enabled&&rewardInSeason(row,now)&&normalizeReward(row)).map(({id,...row})=>({id,...normalizeReward(row),revision:rewardQuoteRevision(row)})),balance:Math.max(0,data.balance||0),xp:Math.max(0,data.reputationXp||0),visible:fromFsDoc(prefs||{}).visible===true})
  }
  if(action==='points_redeem'){
    const {rewardId,requestId,expectedCost,expectedRevision}=req.body||{}
    if(!isSafeId(rewardId)||!isSafeId(requestId))return error(400,'طلب الاستبدال غير صالح.')
    const receiptPath='rewardRedemptions/'+hash(user.uid+'|'+requestId)
    const retry=async()=>{
      const receipt=fromFsDoc(await read(receiptPath)||{})
      return receipt.uid===user.uid&&receipt.rewardId===rewardId?receipt:null
    }
    const result=receipt=>res.status(200).json({ok:true,expiresAt:receipt.expiresAt})
    const existing=await retry()
    if(existing)return result(existing)
    // A retry of an already committed request is returned above, even after a catalog change. New requests need explicit consent.
    const rejectQuote=(code,message)=>res.status(409).json({error:message,code})
    if(!Number.isInteger(expectedCost)||expectedCost<1||typeof expectedRevision!=='string'||!/^[a-f0-9]{64}$/.test(expectedRevision)){
      return rejectQuote('reward_quote_required','حدّث التطبيق أو المتجر لتأكيد تكلفة المكافأة قبل الاستبدال. مفيش نقاط اتخصمت.')
    }
    const [balance,reward,grant]=await Promise.all([read('pointsBalances/'+user.uid),read('rewardsCatalog/'+rewardId),read(`rewardGrants/${user.uid}/items/${rewardId}`)])
    const currentTerms=fromFsDoc(reward||{})
    if(expectedCost!==currentTerms.cost||expectedRevision!==rewardQuoteRevision(currentTerms)){
      return rejectQuote('reward_quote_changed','سعر المكافأة أو شروطها اتغيّروا. مفيش نقاط اتخصمت. راجع العرض الجديد وأكّد من جديد.')
    }
    const plan=redemptionWrites({root,uid:user.uid,balance,reward,grant,requestId,now})
    if(plan.error)return error(409,plan.error)
    if(await commit(plan.writes))return result(plan)
    const repeated=await retry()
    return repeated?result(repeated):rejectQuote('reward_quote_changed','الرصيد أو المكافأة اتغيّروا. حدّث المتجر وأكّد من جديد.')
  }
  if(['points_knowledge_stage','points_knowledge_publish','points_knowledge_reject'].includes(action)){
    const staging=action==='points_knowledge_stage'
    const staff=await requireStaff(req,staging?'tickets':'services')
    if(!staff.ok)return error(staff.status,staff.error)
    if(action==='points_knowledge_publish'){
      const editor=await requireStaff(req,['catalog','settings'])
      if(!editor.ok)return error(editor.status,'تحتاج صلاحية تحرير دليل الأسرة.')
    }
    const ref=req.body?.reference
    if(!isSafeId(ref))return error(400,'مرجع المشاركة غير صالح.')
    const at=new Date(now).toISOString()
    if(staging){
      const post=fromFsDoc(await read('communityPosts/'+ref)||{})
      if(post.status!=='active'||!isSafeId(post.uid))return error(409,'المشاركة غير متاحة للترشيح.')
      const draft=partialUpdateWrite(`${root}/radarQueue/knowledge_${awardKey('knowledge',ref).slice(0,24)}`,{
        mode:'family',status:'pending',workflowStage:'needs_verification',title:'مساهمة مجتمع للمراجعة',sourceName:'مجتمع رفيق',
        sourcePostId:ref,knowledgeCandidate:true,submittedBy:staff.email
      },{exists:false})
      draft.updateTransforms=[{fieldPath:'createdAt',setToServerValue:'REQUEST_TIME'}]
      return await commit([draft])?res.status(200).json({ok:true}):error(409,'المشاركة موجودة في المراجعة بالفعل.')
    }
    const candidate=await read('radarQueue/'+ref)
    const draft=fromFsDoc(candidate||{})
    if(!candidate?.updateTime||draft.status!=='pending'||draft.knowledgeCandidate!==true||!isSafeId(draft.sourcePostId))return error(409,'الترشيح مش متاح للنشر.')
    if(action==='points_knowledge_reject'){
      return await commit([
        partialUpdateWrite(candidate.name,{status:'rejected',workflowStage:'rejected',reviewedAt:at,reviewedBy:staff.email},{updateTime:candidate.updateTime}),
        partialUpdateWrite(`${root}/auditLog/${randomUUID()}`,{action:'knowledge_reject',detail:ref,by:staff.email,ts:at},{exists:false})
      ])?res.status(200).json({ok:true}):error(409,'تعذر حفظ الرفض.')
    }
    const original=fromFsDoc(await read('communityPosts/'+draft.sourcePostId)||{})
    if(original.status!=='active'||!isSafeId(original.uid))return error(409,'المشاركة الأصلية مش متاحة.')
    const eligible=fromFsDoc(await read('users/'+original.uid)||{})
    if(original.uid===user.uid||eligible.email?.toLowerCase()===staff.email)return error(403,'المشرف ما يعتمدش مساهمة حسابه.')
    const {title,summary,sourceUrl,confirmed}=req.body||{}
    if(confirmed!==true||typeof title!=='string'||!title.trim()||title.length>100||typeof summary!=='string'||!summary.trim()||summary.length>750||
        !isValidHttpsUrl(sourceUrl)||sourceUrl.length>500||!['mohp.gov.eg','www.mohp.gov.eg','digital.gov.eg','www.unicef.org','www.who.int'].includes(new URL(sourceUrl).hostname)){
      return error(400,'اكتب ملخص من غير بيانات شخصية، ورابط مصدر من الجهات المعتمدة، وأكد المراجعة والحقوق.')
    }
    const app=fromFsDoc(await read('settings/app')||{})
    const reward=qualifiedRules(app.communityPointsRules).radarApproved
    const writes=[
      partialUpdateWrite(`${root}/familyGuides/${ref}`,{type:'qa',age:'الكل',q:title.trim(),a:summary.trim(),sourceUrl,source:'مراجعة بشرية · اقتراح مجتمع',sourcePostId:draft.sourcePostId,verifiedAt:at.slice(0,10),updatedAt:at},{exists:false}),
      partialUpdateWrite(candidate.name,{status:'published',workflowStage:'published',publishedAt:at,reviewedBy:staff.email,sourceUrl},{updateTime:candidate.updateTime}),
      partialUpdateWrite(`${root}/auditLog/${randomUUID()}`,{action:'knowledge_publish',detail:ref,by:staff.email,ts:at},{exists:false}),
      ...qualifiedAwardWrites({root,kind:'radarApproved',reference:draft.sourcePostId,uid:original.uid,actor:user.uid,points:reward,at})
    ]
    return await commit(writes)?res.status(200).json({ok:true}):error(409,'الترشيح اتراجع قبل كده أو اتغير.')
  }
  // Community work asks for the community box. It asked for the ticket box, so ticket staff could review reports and
  // grant points while the community moderators - the people the screen is for - were refused (25 Dec review).
  // points_catalog_* stays owner-only through the null above, and the community_mod rule is the same one the community
  // screen uses (src/utils/communityAdminAccess.js).
  const staff=await requireStaff(req,action.startsWith('points_catalog')?null:'community',{communityMod:true})
  if(!staff.ok)return error(staff.status,staff.error)
  if(action.startsWith('points_catalog')&&staff.role!=='owner')return error(403,'إدارة المكافآت متاحة للمالك.')
  if(action==='points_catalog_policy_read'){
    const current=await read('rewardPolicies/bestAnswer')
    if(current&&!validBestAnswerPolicy(fromFsDoc(current)))return error(503,'سياسة المكافآت المسجلة غير صالحة. المنح الجديد متوقف.')
    return res.status(200).json({ok:true,policy:bestAnswerPolicy(current?fromFsDoc(current):{enabled:false,bonus:15}),revision:current?.updateTime||null,configured:!!current})
  }
  if(action==='points_catalog_policy_save'){
    const value=req.body?.value
    if(!validBestAnswerPolicy(value))return error(400,'راجع بونص الإجابة وسياسة المكافآت الجديدة.')
    const current=await read('rewardPolicies/bestAnswer')
    if(!Object.hasOwn(req.body,'expectedRevision')||req.body.expectedRevision!==(current?.updateTime||null))return error(409,'الإعدادات اتغيرت. حدّث السياسة وافتح المراجعة تاني.')
    const at=new Date(now).toISOString(),previous=bestAnswerPolicy(current?fromFsDoc(current):{enabled:false,bonus:15})
    const saved=await commit([
      partialUpdateWrite(`${root}/rewardPolicies/bestAnswer`,value,current?{updateTime:current.updateTime}:{exists:false}),
      partialUpdateWrite(`${root}/auditLog/${randomUUID()}`,{action:'best_answer_policy_save',by:staff.email,ts:at,before:previous,after:value,futureOnly:true},{exists:false})
    ])
    return saved?res.status(200).json({ok:true}):error(409,'تعذر حفظ السياسة وسجلها. حدّث واقرأ النتيجة قبل إعادة المحاولة.')
  }
  if(action==='points_catalog_list') {
    const [rows,redemptions]=await Promise.all([query('','rewardsCatalog','updatedAt',100),query('','rewardRedemptions','at',25)])
    return res.status(200).json({ok:true,rows,redemptions})
  }
  if(action==='points_catalog_grant'){
    const {uid,kind,target,days}=req.body||{}
    if(!isSafeId(uid)||!['avatar','frame'].includes(kind)||!cosmeticTargets(kind,true).some(item=>item.id===target)||!Number.isInteger(days)||days<1||days>365){
      return error(400,'اختار حساب وأفاتار أو إطار صالح ومدة من يوم لسنة.')
    }
    if(!await read('users/'+uid)&&!await read('communityProfiles/'+uid))return error(404,'الحساب مش موجود.')
    const at=new Date(now).toISOString()
    const expiresAt=new Date(now+days*86400000).toISOString()
    const path=`rewardGrants/${uid}/items/admin_${hash(kind+'|'+target).slice(0,28)}`
    const previous=await read(path)
    const saved=await commit([
      partialUpdateWrite(`${root}/${path}`,{kind,target,expiresAt},previous?{updateTime:previous.updateTime}:{exists:false}),
      partialUpdateWrite(`${root}/auditLog/${randomUUID()}`,{action:'cosmetic_grant',detail:kind+' '+target,targetUid:uid,expiresAt,by:staff.email,ts:at},{exists:false})
    ])
    return saved?res.status(200).json({ok:true,expiresAt}):error(409,'تعذر حفظ المنحة. حدّث الصفحة وحاول تاني.')
  }
  if(action==='points_catalog_save'){
    const value=normalizeReward(req.body?.value)
    const id=req.body?.id||randomUUID()
    if(!isSafeId(id)||!value)return error(400,'راجع التكلفة والمدة والهدف والحدود.')
    const existing=await read('rewardsCatalog/'+id)
    if(!rewardRevisionMatches(req.body,existing))return error(409,'المكافأة اتغيّرت. حدّث القائمة وافتحها تاني قبل الحفظ.')
    const at=new Date(now).toISOString()
    const saved=await commit([
      partialUpdateWrite(`${root}/rewardsCatalog/${id}`,{...value,updatedAt:at},existing?{updateTime:existing.updateTime}:{exists:false}),
      partialUpdateWrite(`${root}/auditLog/${randomUUID()}`,{action:'reward_catalog_save',detail:id,by:staff.email,ts:at},{exists:false})
    ])
    return saved?res.status(200).json({ok:true,id}):error(409,'تعذر حفظ المكافأة.')
  }
  const ref=req.body?.reference
  if(!isSafeId(ref)||!['points_post_award','points_report_award'].includes(action))return error(400,'مرجع التقييم مش صالح.')
  const isPost=action==='points_post_award'
  const kind=isPost?'usefulPost':'correctReport'
  const raw=await read((isPost?'communityPosts/':'communityReports/')+ref)
  const subject=fromFsDoc(raw||{})
  const uid=isPost?subject.uid:subject.reporterUid
  if(!raw?.updateTime||!uid||(isPost?subject.status!=='active':subject.reason!=='misleading'||subject.status!=='open')){
    return error(409,'السجل مش متاح للاعتماد.')
  }
  const subjectAccount=fromFsDoc(await read('users/'+uid)||{})
  if(subjectAccount.email?.toLowerCase()===staff.email)return error(403,'المشرف ما يراجعش مكافأة حسابه.')
  const profile=fromFsDoc(await read('communityProfiles/'+uid)||{})
  if(profile.banned)return error(409,'حساب المساهم موقوف.')
  const app=fromFsDoc(await read('settings/app')||{})
  const at=new Date(now).toISOString()
  const writes=qualifiedAwardWrites({root,kind,reference:ref,uid,actor:user.uid,points:qualifiedRules(app.communityPointsRules)[kind],at})
  if(!writes.length)return error(409,'المراجعة دي غير مؤهلة للنقاط.')
  writes.push(partialUpdateWrite(raw.name,isPost?{qualifiedAt:at}:{status:'resolved',resolvedAt:at,resolvedBy:staff.email},{updateTime:raw.updateTime}))
  return (await commit(writes))?res.status(200).json({ok:true}):error(409,'السجل اتراجع قبل كده أو اتغير.')
}

export async function rewardTargetExpiry(base,headers,uid,kind,target,now) {
  let pageToken=''
  let end=now
  do{
    const response=await fetch(`${base}/rewardGrants/${uid}/items?pageSize=100${pageToken?'&pageToken='+encodeURIComponent(pageToken):''}`,{headers})
    // A grant list that could not be read is not an empty list. Answering '' here says «no reward», and the caller
    // refuses an avatar or a frame the person already spent points on, with a sentence saying it needs a reward.
    // The caller is told the read failed instead, and decides what to say.
    if(!response.ok)throw Object.assign(new Error('Reward grants unavailable'),{status:503,code:'reward_grants_unavailable'})
    const page=await response.json()
    for(const row of page.documents||[]){
      const grant=fromFsDoc(row)
      if(grant.kind===kind&&grant.target===target&&Date.parse(grant.expiresAt)>end)end=Date.parse(grant.expiresAt)
    }
    pageToken=page.nextPageToken
  }while(pageToken)
  return end>now?new Date(end).toISOString():''
}

export async function rewardTargetActive(...args) {
  return Boolean(await rewardTargetExpiry(...args))
}
