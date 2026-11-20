import { APP_THEMES, AVATARS, AVATAR_FRAMES, SPECIAL_EMOTES, BADGE_DEFS } from './communityProfile.js'

export const SEASONAL_BADGES = [
  { id:'nile_season', label:'موسم النيل', symbol:'✦' },
  { id:'heritage_season', label:'موسم التراث', symbol:'◈' }
]

export const COSMETIC_KINDS = {theme:'ثيم',frame:'إطار',avatar:'أفاتار',badge:'شارة موسمية',emote:'ملصق للحساب'}

export function cosmeticTargets(kind, exclusive = false) {
  const all = {theme:APP_THEMES,frame:AVATAR_FRAMES,avatar:AVATARS,badge:SEASONAL_BADGES,emote:SPECIAL_EMOTES}
  return (all[kind] || []).filter(item=>exclusive || !item.vipOnly)
}

export function validAvatarImage(value) {
  return typeof value==='string' && value.length<=40000 && /^data:image\/jpeg;base64,\/9j\/[a-z0-9+/]+={0,2}$/i.test(value)
}

export function rewardInSeason(reward, now=Date.now()) {
  const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now)
  const date=['year','month','day'].map(key=>parts.find(part=>part.type===key).value).join('-')
  return (!reward.seasonStart||reward.seasonStart<=date)&&(!reward.seasonEnd||reward.seasonEnd>=date)
}

export function publicAppearance(profile, now=Date.now()) {
  const isPro=profile.isPro===true&&Date.parse(profile.proAppearanceUntil)>now
  const avatar=AVATARS.find(row=>row.id===profile.avatarId)
  const frame=AVATAR_FRAMES.find(row=>row.id===profile.frameId)
  const visible=(def,expiry)=>!def?.proOnly || Date.parse(expiry)>now || isPro&&!def.vipOnly
  return {
    isPro,
    avatarId:visible(avatar,profile.avatarRewardUntil)?profile.avatarId:'av_1',
    frameId:visible(frame,profile.frameRewardUntil)?profile.frameId:'default',
    nameColor:isPro?profile.nameColor:'',
    badges:(Array.isArray(profile.badges)?profile.badges:[]).filter(id=>isPro||!(id==='pro_supporter'||BADGE_DEFS[id]?.proOnly))
  }
}
