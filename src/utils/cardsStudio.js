import { isValidHttpsUrl } from './dataValidation.js'

export const CARD_PALETTES = Object.freeze({
  nile:{ label:'النيل', background:'#F0F8F4', accent:'#123F46' },
  sand:{ label:'البردي', background:'#FFF8E8', accent:'#78350F' },
  sea:{ label:'البحر', background:'#EFF7FF', accent:'#0C4A6E' }
})

const text=(value,max)=>typeof value==='string'?value.trim().slice(0,max):''
export function cardsStudio(raw) {
  if (raw?.schemaVersion!==1 || !Array.isArray(raw.templates) || raw.templates.length>20) return null
  const ids=new Set()
  const templates=[]
  for (const template of raw.templates) {
    const id=text(template.id,40)
    const title=text(template.title,64)
    const body=text(template.body,700)
    const source=text(template.source,500)
    if (!/^[a-z0-9_-]{1,40}$/.test(id)||ids.has(id)||!title||!body||!Object.hasOwn(CARD_PALETTES,template.palette)||!isValidHttpsUrl(source)) return null
    ids.add(id)
    templates.push({id,title,body,source,palette:template.palette,published:template.published===true})
  }
  return {schemaVersion:1,templates}
}
