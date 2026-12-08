import {SCHOOLS} from '../src/data/schools.js'
import {SCHOOL_EDIT_FIELDS} from '../src/admin/schoolEditor.js'

// Imported values are manual source entries, not inherited official field checks.
export function catalogSchoolValue(id,value,current){
 const baseline={...(SCHOOLS.find(row=>row.id===id)||{}),...(current||{})}
 const changed=[...Object.keys(SCHOOL_EDIT_FIELDS),'lat','lng'].filter(key=>Object.hasOwn(value,key)&&String(value[key])!==String(baseline[key]??''))
 const fields=[...new Set([...(Array.isArray(baseline.schoolEdit?.fields)?baseline.schoolEdit.fields:[]),...changed])]
 const fieldSources={...baseline.fieldSources}
 for(const key of changed)delete fieldSources[key]
 return {...value,fieldSources,schoolEdit:{sourceUrl:value.source,sourceDate:value.verifiedAt,fields,verification:'unconfirmed'},...(changed.some(key=>['name','area','gov','address','lat','lng'].includes(key))?{coordinatesVerified:false}:{})}
}
