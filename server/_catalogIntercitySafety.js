import {INTERCITY_EDIT_FIELDS} from '../src/admin/intercityEditor.js'

// A new imported route description is not a fresh schedule or fare check.
export function catalogIntercityValue(value,current){
 const changed=Object.keys(INTERCITY_EDIT_FIELDS).filter(key=>Object.hasOwn(value,key)&&String(value[key])!==String(current?.[key]??''))
 return {...value,fareVerifiedAt:null,scheduleVerifiedAt:null,contentEdit:{sourceUrl:value.source,sourceDate:value.verifiedAt,fields:changed,verification:'unconfirmed'}}
}
