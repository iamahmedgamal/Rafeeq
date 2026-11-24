const keys=['name','origin','destination','stops','fare','version','status','description','provider','mode','lineNo','serviceClass','fareReview']
export function transitReviewBinding(route){
 return Object.fromEntries(keys.map(key=>[key,key==='fareReview'?JSON.stringify(route?.fareReview?Object.fromEntries(['fare','evidence','verifiedAt','by'].map(k=>[k,String(route.fareReview[k]??'')])):null):Array.isArray(route?.[key])?route[key].map(String):String(route?.[key]??'')]))
}
export function sameTransitReviewBinding(route,expected){
 return !!expected&&typeof expected==='object'&&!Array.isArray(expected)&&Object.keys(expected).length===keys.length&&JSON.stringify(transitReviewBinding(route))===JSON.stringify(Object.fromEntries(keys.map(key=>[key,expected[key]])))
}
