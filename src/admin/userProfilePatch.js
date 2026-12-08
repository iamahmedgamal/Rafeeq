const keys=['displayName','username','customTag','avatarId','frameId','points','manualBadges','nameColor','emoteId']
const canonical=value=>JSON.stringify(value&&typeof value==='object'&&!Array.isArray(value)?Object.fromEntries(Object.keys(value).sort().map(key=>[key,JSON.parse(canonical(value[key])||'null')])):value)
export function profilePatch(beforeForm,afterForm,profile={}){
 const after={},expected={}
 for(const key of keys){if(canonical(beforeForm[key])===canonical(afterForm[key]))continue;after[key]=afterForm[key];expected[key]={exists:Object.hasOwn(profile,key),...(Object.hasOwn(profile,key)?{value:profile[key]}:{})}}
 return {after,expected}
}
export function profilePatchMatches(profile,expected){
 if(!expected||typeof expected!=='object'||Array.isArray(expected)||!Object.keys(expected).length||Object.keys(expected).some(key=>!keys.includes(key)))return false
 return Object.entries(expected).every(([key,entry])=>entry&&typeof entry==='object'&&typeof entry.exists==='boolean'&&Object.hasOwn(profile,key)===entry.exists&&(!entry.exists||canonical(profile[key])===canonical(entry.value)))
}
