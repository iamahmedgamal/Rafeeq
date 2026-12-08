// Exact decision-bearing fields, excluding display IDs and server timestamp wrappers.
export function filterReviewSnapshot(value={}){
 return Object.fromEntries(['source','status','targetType','type','postId','commentId','uid','operation','title','fullText','originalTitle','originalBody','baseUpdateTime','tag','requestedByUid'].map(key=>[key,value[key]??null]))
}
