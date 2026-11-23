import {useEffect,useState} from 'react'
import {doc,onSnapshot} from 'firebase/firestore'
import {db} from '../firebase'
import {communityNoticeTarget,communityTargetKey,isCommunityNotice,visibleCommunityNotices,removeInactiveDelivered} from './communityNotifications'
import {isNative} from './reminders'
// Watch only targets already present in this user's authorized inbox. Never query hidden content as staff.
export function useCommunityNoticeVisibility(messages,uid){
 const [source,setSource]=useState({uid:null,states:{}})
 const targets=[...new Map(messages.map(row=>[communityTargetKey(row),communityNoticeTarget(row)]).filter(([key])=>key)).entries()]
 const signature=JSON.stringify(targets)
 useEffect(()=>{
  if(!uid){setSource({uid:null,states:{}});return}
  let live=true;const states={},parts={},stops=[]
  const update=(key,part,state)=>{if(!live)return;parts[key]={...parts[key],[part]:state};const value=parts[key];states[key]=value.post==='inactive'||value.comment==='inactive'?'inactive':value.post==='active'&&(!value.needsComment||value.comment==='active')?'active':'unknown';setSource({uid,states:{...states}})}
  for(const [key,target] of JSON.parse(signature)){
   parts[key]={needsComment:!!target.commentId}
   const watch=(path,part)=>stops.push(onSnapshot(doc(db,...path),{includeMetadataChanges:true},snap=>{
    if(snap.metadata.fromCache){update(key,part,'unknown');return}
    update(key,part,snap.exists()&&snap.data().status==='active'?'active':'inactive')
   },error=>update(key,part,error.code==='permission-denied'?'inactive':'unknown')))
   watch(['communityPosts',target.postId],'post')
   if(target.commentId)watch(['communityPosts',target.postId,'comments',target.commentId],'comment')
  }
  setSource({uid,states:{...states}})
  return()=>{live=false;stops.forEach(stop=>stop())}
 },[signature,uid])
 const states=source.uid===uid?source.states:{}
 useEffect(()=>{
  if(!uid||!Object.values(states).includes('inactive'))return
  let live=true
  const clean=async()=>{try{
   if(isNative()){const {PushNotifications}=await import('@capacitor/push-notifications');if(live)await removeInactiveDelivered(PushNotifications,states)}
   else if('serviceWorker' in navigator){const registration=await navigator.serviceWorker.getRegistration();const notices=await registration?.getNotifications();if(live)for(const notice of notices||[])if(states[communityTargetKey(notice.data)]==='inactive')notice.close()}
  }catch{/* No claim that offline/unsupported system notifications were recalled. */}}
  clean();window.addEventListener('focus',clean);document.addEventListener('visibilitychange',clean)
  return()=>{live=false;window.removeEventListener('focus',clean);document.removeEventListener('visibilitychange',clean)}
 },[uid,states])
 return {messages:visibleCommunityNotices(messages,states),pending:messages.some(row=>isCommunityNotice(row)&&!['active','inactive'].includes(states[communityTargetKey(row)])),states}
}
