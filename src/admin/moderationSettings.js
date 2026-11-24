import {adminUsername,RESERVED_USERNAMES} from '../utils/usernames.js'
export const moderationSettingsSnapshot=value=>Object.fromEntries(['blockedWords','whitelistWords','reservedUsernames'].map(key=>[key,Array.isArray(value?.[key])?value[key]:null]))
export function moderationSettingsDraft({blockedWords=[],whitelistWords=[],reservedUsernames=[]}={}){
 if(![blockedWords,whitelistWords,reservedUsernames].every(Array.isArray))throw Error('القوائم لازم تكون قوائم نصية.')
 const clean=(rows,max)=>{const list=[...new Set(rows.map(x=>String(x).trim()).filter(Boolean))];if(list.length>max)throw Error('عدد عناصر القائمة أكبر من الحد المسموح: '+max);return list}
 const reserved=reservedUsernames.map(adminUsername);if(reserved.some(x=>x===null))throw Error('كل اسم محجوز لازم يكون من حرف إلى64 حرف إنجليزي أو رقم أو شرطة سفلية.')
 return{blockedWords:clean(blockedWords,500),whitelistWords:clean(whitelistWords,300),reservedUsernames:clean([...RESERVED_USERNAMES,...reserved],500)}
}
