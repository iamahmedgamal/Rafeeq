// Exact document-bound collective route corrections have their own reviewed
// contract. Ordinary text rows must not inherit prior edit or fare evidence.
export function catalogBusValue(value,current){
 if(value.targetNo)return value
 const fields=['no','route','line','hub','dep','arr','fare','price','stops'].filter(key=>Object.hasOwn(value,key)&&JSON.stringify(value[key])!==JSON.stringify(current?.[key]))
 return {...value,fareVerifiedAt:null,scheduleVerifiedAt:null,currentOperationConfirmed:false,contentEdit:{sourceUrl:value.source,sourceDate:value.verifiedAt,fields,verification:'unconfirmed'}}
}
