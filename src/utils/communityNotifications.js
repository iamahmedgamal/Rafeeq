export const communityId=value=>typeof value==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(value)?value:''
export function communityNoticeTarget(value){
 const postId=communityId(value?.postId),commentId=communityId(value?.commentId)
 return postId?{postId,commentId}:null
}
export function communityTargetKey(value){const target=communityNoticeTarget(value);return target?`${target.postId}/${target.commentId}`:''}
export function isCommunityNotice(value){return !!value?.postId||String(value?.from||'').startsWith('community')||value?.targetTab==='community'}
export function visibleCommunityNotices(messages,states){return messages.filter(row=>!isCommunityNotice(row)||states[communityTargetKey(row)]==='active')}
export function communityTargetUrl(data){const target=communityNoticeTarget(data);if(!target)return '/?tab=community';return '/?tab=community&post='+encodeURIComponent(target.postId)+(target.commentId?'&comment='+encodeURIComponent(target.commentId):'')}
export async function removeInactiveDelivered(plugin,states){
 const delivered=await plugin.getDeliveredNotifications()
 const notifications=delivered.notifications.filter(row=>states[communityTargetKey(row.data||row.extra)]==='inactive')
 if(notifications.length)await plugin.removeDeliveredNotifications({notifications})
 return notifications.length
}
