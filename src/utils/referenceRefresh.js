// A confirmed empty reference read means no cloud overrides. Failure/throttle keeps the last visible copy.
export function refreshedOverrides(previous,result){
 if(!result?.ok||result.throttled)return previous
 return result.docs===null?[]:Array.isArray(result.docs)?result.docs:previous
}
