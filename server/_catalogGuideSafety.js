// Imported Q&A text must not inherit the prior editor's source attribution.
export function catalogGuideValue(value,current){
 const fields=['q','a','age'].filter(key=>Object.hasOwn(value,key)&&value[key]!==current?.[key])
 return {...value,contentEdit:{sourceUrl:value.source,sourceDate:value.verifiedAt,fields,verification:'unconfirmed'}}
}
