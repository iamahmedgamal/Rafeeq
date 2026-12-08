// A source URL supplied during import is evidence of an entry, not an official
// recheck of a train's schedule, price, class or current operation.
export function catalogTrainValue(value,current){
 // Explicit complete source-bound stop-time imports retain their existing
 // reviewed schedule contract. This guard prevents inherited checks on text-only edits.
 if(Array.isArray(value.stopTimes))return value
 const fields=['no','trainClass','line','dep','arr','stops','stopTimes','fare','price'].filter(key=>Object.hasOwn(value,key)&&JSON.stringify(value[key])!==JSON.stringify(current?.[key]))
 return {...value,priceVerifiedAt:null,fareVerifiedAt:null,scheduleVerifiedAt:null,currentOperationConfirmed:false,contentEdit:{sourceUrl:value.source,sourceDate:value.verifiedAt,fields,verification:'unconfirmed'}}
}
