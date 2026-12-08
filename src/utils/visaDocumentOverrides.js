import { validateOverrideItem } from './appContent.js'
import { visaPreparation, visaRowId } from './visaPreparation.js'

export function mergeVisaDocumentOverrides(countryId, type, items = []) {
  const base = visaPreparation(countryId, type), documents = [], guidance = []
  const hits = new Map(items.map(validateOverrideItem).filter(row => row?.kind === 'visaDocument' && row.countryId === countryId && row.typeId === type.id).map(row => [row.rowId, row]))
  for (const [classification, rows] of [['document', base.documents], ['guidance', base.guidance]]) {
    for (const row of rows) {
      const hit = hits.get(visaRowId(row))
      // An edited text cannot inherit an issuer or claim the original source supports it.
      const next = hit ? { ...row, text: hit.patch.text, issuer: hit.patch.classification==='document'&&hit.patch.issuerText ? {text:hit.patch.issuerText,url:hit.patch.issuerUrl,...(hit.patch.issuerDirectoryUrl?{directoryUrl:hit.patch.issuerDirectoryUrl}:{}),readAt:hit.sourceDate,adminOverride:true} : null, src: [], contentSource: { url: hit.sourceUrl, date: hit.sourceDate } } : row
      ;((hit?.patch.classification || classification) === 'document' ? documents : guidance).push(next)
    }
  }
  return { documents, guidance }
}

// Preparation marks apply to these exact requirements and their evidence only.
// Include classification, issuer and resolved source metadata, not just display text.
export function visaChecklistRevision(preparation,type,sources=[]){
 const sourceById=new Map(sources.map(source=>[source.id,source]))
 const rows=classification=>(preparation[classification]||[]).map(row=>[row.id,row.text,row.contentSource||null,row.issuer||null,(row.src||[]).map(id=>[id,sourceById.get(id)||null])])
 return JSON.stringify([type?.id,type?.creationSource||null,rows('documents'),rows('guidance')])
}
