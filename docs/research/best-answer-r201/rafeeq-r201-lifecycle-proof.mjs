import assert from 'node:assert/strict'
import {planBestAnswerReward,bestAnswerDeletionWrites} from '/downloads/rafeeq-post311/server/_bestAnswerRewards.js'
import {toFsDoc,fromFsDoc,partialUpdateWrite} from '/downloads/rafeeq-post311/server/_firebaseAdmin.js'
const root='projects/rafeeq-22196/databases/(default)/documents',base='http://127.0.0.1:8085/v1/'+root,headers={Authorization:'Bearer owner','Content-Type':'application/json'}
const put=async(p,v)=>{const r=await fetch(base+'/'+p,{method:'PATCH',headers,body:JSON.stringify({fields:toFsDoc(v)})});assert.ok(r.ok,await r.text())},read=async p=>{const r=await fetch(base+'/'+p,{headers});if(r.status===404)return null;assert.ok(r.ok);return r.json()},value=async p=>fromFsDoc(await read(p)||{}),commit=async writes=>fetch(base+':commit',{method:'POST',headers,body:JSON.stringify({writes})})
await fetch('http://127.0.0.1:8085/emulator/v1/projects/rafeeq-22196/databases/(default)/documents',{method:'DELETE'})
for(const uid of ['first','second'])await put('communityProfiles/'+uid,{uid,points:10,bestAnswersCount:0,sentinel:'keep'})
await put('communityPosts/q',{uid:'asker',status:'active'})
for(const [id,uid] of [['c1','first'],['c2','second']])await put('communityPosts/q/comments/'+id,{uid,status:'active'})
const args={root,read,postId:'q',actor:'asker',eligible:true,settings:{bestAnswerPolicy:{enabled:true,bonus:15}},at:'2026-01-31T23:00:00Z'}
const select=async(id)=>{const postRaw=await read('communityPosts/q'),nextCommentRaw=await read('communityPosts/q/comments/'+id),plan=await planBestAnswerReward({...args,postRaw,nextCommentRaw,nextCommentId:id});return{plan,writes:[partialUpdateWrite(postRaw.name,{acceptedCommentId:id},{updateTime:postRaw.updateTime}),...plan.writes]}}
let op=await select('c1');assert.ok((await commit(op.writes)).ok);assert.equal((await value('pointsBalances/first')).balance,15)
// A cosmetic redemption has already spent the earned15. Withdrawal may offset future earnings, not revoke this grant.
await put('pointsBalances/first',{balance:0,reputationXp:15,sentinel:'keep'});await put('rewardGrants/first/items/cosmetic',{expiresAt:'2027-01-01T00:00:00Z'})
args.settings.bestAnswerPolicy.bonus=77;args.at='2026-03-01T10:00:00Z'
const a=await select('c2'),stale=await select('c2');assert.ok((await commit(a.writes)).ok);assert.equal((await commit(stale.writes)).ok,false)
assert.equal((await value('pointsBalances/first')).balance,-15);assert.equal((await value('pointsBalances/first')).reputationXp,0);assert.equal((await value('pointsBalances/second')).balance,15);assert.equal((await value('pointsMonths/2026-02/members/second')).reputationXp,15);assert.equal((await value('pointsMonths/2026-03/members/second')).reputationXp,undefined);assert.equal((await value('rewardGrants/first/items/cosmetic')).expiresAt,'2027-01-01T00:00:00Z')
const postRaw=await read('communityPosts/q'),commentRaw=await read('communityPosts/q/comments/c2'),writes=await bestAnswerDeletionWrites({...args,postRaw,targetType:'comment',commentId:'c2'})
assert.ok((await commit([partialUpdateWrite(commentRaw.name,{status:'deleted',isAccepted:false},{updateTime:commentRaw.updateTime}),...writes])).ok);assert.equal((await value('pointsBalances/second')).balance,0);assert.equal((await value('communityPosts/q')).acceptedCommentId,'');assert.equal((await value('communityProfiles/first')).sentinel,'keep')
assert.deepEqual(await bestAnswerDeletionWrites({...args,postRaw:await read('communityPosts/q'),targetType:'comment',commentId:'c2'}),[])
console.log(JSON.stringify({realFirestoreEmulator:true,newAward:true,recordedAmountAndMonth:true,spentShortfall:true,noRevocation:true,duplicateConcurrentCommitRejected:true,deleteAtomic:true,repeatDeleteNoOp:true,unknownFieldsPreserved:true}))
