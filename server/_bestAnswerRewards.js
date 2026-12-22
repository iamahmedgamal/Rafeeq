import {createHash} from 'node:crypto'
import {fromFsDoc,partialUpdateWrite,isSafeId} from './_firebaseAdmin.js'
import {computeEarnedBadges} from '../src/utils/communityProfile.js'
import {cairoPeriod,awardKey} from './_rewards.js'
import {bestAnswerPolicy} from '../src/utils/bestAnswerPolicy.js'
const exists=raw=>raw?{updateTime:raw.updateTime}:{exists:false}
const increment=(name,values)=>({update:{name,fields:{}},updateMask:{fieldPaths:[]},updateTransforms:Object.entries(values).map(([fieldPath,value])=>({fieldPath,increment:{integerValue:String(value)}}))})
// Only versioned awards introduced by this policy participate. Old events are never migrated.
export async function planBestAnswerReward({root,read,postId,postRaw,nextCommentId='',nextCommentRaw=null,actor,eligible=false,settings,at,withdraw=false}){
 const post=fromFsDoc(postRaw),path='qualifiedAwards/'+awardKey('bestAnswer',postId),raw=await read(path),prior=fromFsDoc(raw||{}),policy=bestAnswerPolicy(settings?.bestAnswerPolicy,settings?.communityPointsRules?.bestAnswer)
 if(raw&&prior.policyVersion!==1)return {handled:false,writes:[]}
 if(!raw&&withdraw)return {handled:false,writes:[]}
 if(!raw&&post.acceptedCommentId)return {handled:false,writes:[]}
 const suppressed=!raw&&(!policy.enabled||!eligible)
 const next=fromFsDoc(nextCommentRaw||{}),nextUid=withdraw||suppressed||(raw&&prior.suppressed)?'':next.uid
 if(!withdraw&&!suppressed&&!prior.suppressed&&(!isSafeId(nextUid)||nextUid===post.uid||next.status!=='active'))throw Error('Invalid reward recipient')
 const amount=raw?prior.points:suppressed?0:policy.bonus,month=raw?prior.month:cairoPeriod(new Date(at)).slice(0,7)
 if(!Number.isInteger(amount)||amount<0||amount>100||!/^\d{4}-\d{2}$/.test(month))throw Error('Invalid recorded best-answer award')
 const oldUid=raw&&prior.active?prior.uid:''
 if(raw&&oldUid===nextUid&&prior.commentId===nextCommentId)return {handled:true,writes:[]}
 const deltas=new Map(),add=(uid,sign)=>{if(uid)deltas.set(uid,(deltas.get(uid)||0)+sign)}
 add(oldUid,-1);add(nextUid,1)
 const writes=[]
 for(const [uid,sign] of deltas){
  if(!sign)continue
  const profileRaw=await read('communityProfiles/'+uid)
  if(!profileRaw?.updateTime)throw Error('تعذر تأكيد حساب صاحب الإجابة. مفيش تغيير اتحفظ.')
  const profile=fromFsDoc(profileRaw),points=Math.max(0,(Number(profile.points)||0)+sign*amount),count=Math.max(0,(Number(profile.bestAnswersCount)||0)+sign)
  writes.push(partialUpdateWrite(`${root}/communityProfiles/${uid}`,{points,bestAnswersCount:count,badges:computeEarnedBadges({...profile,points,bestAnswersCount:count})},exists(profileRaw)))
  // The store balance and the monthly XP are read and clamped at zero instead of incremented: a member who already
  // spent the points and then has the answer withdrawn would otherwise carry a negative balance and negative XP
  // (independent review). The profile write above already clamps; these two documents did not.
  const balRaw=await read('pointsBalances/'+uid)
  const bal=fromFsDoc(balRaw||{})
  writes.push(partialUpdateWrite(`${root}/pointsBalances/${uid}`,{
    balance:Math.max(0,(Number(bal.balance)||0)+sign*amount),
    reputationXp:Math.max(0,(Number(bal.reputationXp)||0)+sign*amount)
  },exists(balRaw)))
  const monthRaw=await read(`pointsMonths/${month}/members/${uid}`)
  const monthDoc=fromFsDoc(monthRaw||{})
  writes.push(partialUpdateWrite(`${root}/pointsMonths/${month}/members/${uid}`,{
    reputationXp:Math.max(0,(Number(monthDoc.reputationXp)||0)+sign*amount)
  },exists(monthRaw)))
 }
 const event={kind:'bestAnswer',reference:postId,policyVersion:1,policyId:'current-answer-v1',points:amount,month,uid:nextUid,commentId:withdraw?'':nextCommentId,active:!!nextUid,suppressed:raw?prior.suppressed===true:suppressed,actor,at:raw?prior.at:at,updatedAt:at,revision:(prior.revision||0)+1}
 writes.push(partialUpdateWrite(`${root}/${path}`,event,exists(raw)))
 const eventId=createHash('sha256').update(path+'|'+event.revision).digest('hex')
 writes.push(partialUpdateWrite(`${root}/rewardLifecycle/${eventId}`,{...event,previousUid:oldUid,previousCommentId:prior.commentId||'',change:withdraw?'withdraw':raw?'transfer':'award'}, {exists:false}))
 return {handled:true,writes,event}
}
export async function bestAnswerDeletionWrites({root,read,postId,targetType,commentId,postRaw,actor,at}){
 const post=fromFsDoc(postRaw)
 if(targetType==='comment'&&post.acceptedCommentId!==commentId)return []
 const plan=await planBestAnswerReward({root,read,postId,postRaw,actor,at,withdraw:true})
 if(!plan.handled||!plan.writes.length)return []
 const writes=[...plan.writes]
 if(targetType==='comment')writes.push(partialUpdateWrite(postRaw.name,{acceptedCommentId:'',updatedAt:at},{updateTime:postRaw.updateTime}))
 // The deleted comment itself is written by the caller. On post deletion fence the accepted comment too.
 if(targetType==='post'&&isSafeId(post.acceptedCommentId)){
  const comment=await read(`communityPosts/${postId}/comments/${post.acceptedCommentId}`)
  if(comment)writes.push(partialUpdateWrite(comment.name,{isAccepted:false},{updateTime:comment.updateTime}))
 }
 return writes
}
