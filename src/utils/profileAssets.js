import { hasArabicIndicDigits } from './dataValidation.js'

export const ASSET_SIZES = {
  avatar:{width:128,height:128,label:'صورة رمزية'},
  frame:{width:160,height:160,label:'إطار شفاف'},
  background:{width:480,height:160,label:'خلفية البروفايل'}
}

export const isStudioAssetId = id => typeof id==='string'&&/^studio_[a-z0-9-]{1,44}$/.test(id)

function validStudioImage(value,kind) {
  if(typeof value!=='string'||value.length>60000)return false
  const pattern=kind==='frame'
    ? /^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]+={0,2}$/
    : /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/
  if(!pattern.test(value))return false
  try{
    const bytes=atob(value.split(',')[1])
    const {width,height}=ASSET_SIZES[kind]
    const code=index=>bytes.charCodeAt(index)
    if(kind==='frame'){
      const int=offset=>code(offset)*16777216+code(offset+1)*65536+code(offset+2)*256+code(offset+3)
      return bytes.slice(12,16)==='IHDR'&&int(16)===width&&int(20)===height&&[4,6].includes(code(25))
    }
    for(let offset=2;offset+8<bytes.length;){
      if(code(offset++)!==255)return false
      let marker=code(offset++)
      while(marker===255)marker=code(offset++)
      const length=code(offset)*256+code(offset+1)
      if(length<2||!Number.isFinite(length))return false
      if([192,193,194].includes(marker)){
        return code(offset+3)*256+code(offset+4)===height&&code(offset+5)*256+code(offset+6)===width
      }
      offset+=length
    }
  }catch{}
  return false
}

export function profileAssets(value) {
  if(value?.schemaVersion!==1||!Array.isArray(value.assets)||value.assets.length>12)return null
  const seen=new Set()
  const assets=[]
  for(const row of value.assets){
    const name=typeof row?.name==='string'?row.name.trim().slice(0,60):''
    if(!name||hasArabicIndicDigits(name)||!isStudioAssetId(row.id)||seen.has(row.id)||!Object.hasOwn(ASSET_SIZES,row.kind)||
        !['free','pro'].includes(row.access)||!validStudioImage(row.image,row.kind)||
        (row.motion&&!(row.motion==='pulse'&&row.kind!=='background')))return null
    seen.add(row.id)
    assets.push({id:row.id,name,kind:row.kind,access:row.access,image:row.image,enabled:row.enabled===true,...(row.motion?{motion:row.motion}:{})})
  }
  return {schemaVersion:1,assets}
}

export function visibleProfileAsset(assets,id,kind,isPro) {
  return assets?.find(row=>row.id===id&&row.kind===kind&&row.enabled&&(row.access==='free'||isPro))||null
}
