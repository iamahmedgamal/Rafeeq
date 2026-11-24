// Display names are labels, not legal identity. One short name is enough; uniqueness belongs to username.
export function displayNameValue(raw){
 if(typeof raw!=='string')return null
 const value=raw.trim().normalize('NFC')
 if(!value||[...value].length>40||/[\p{Cc}\p{Cf}]/u.test(value.replace(/[\u200c\u200d]/g,''))||!/[\p{L}]/u.test(value))return null
 return value
}
export function hasProfileIdentity(profile){return !!displayNameValue(profile?.displayName)&&typeof profile?.username==='string'&&/^[a-z0-9_]{1,64}$/.test(profile.username)}
