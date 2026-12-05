import {samePublicationSnapshot} from '../src/admin/publicationSnapshot.js'
import { handleSiteContentPublication } from './_siteContentPublication.js'
import { handleAppContentPublication } from './_appContentPublication.js'
import { profileAssets } from '../src/utils/profileAssets.js'
import { productCriteria } from '../src/utils/products.js'
import { cardsStudio } from '../src/utils/cardsStudio.js'
import { randomUUID } from 'node:crypto'
import { requireStaff } from './_auth.js'
import { fromFsDoc, getGoogleAccessToken, getServiceAccount, isSafeId, partialUpdateWrite } from './_firebaseAdmin.js'
import { ENTITLEMENT_BOUNDS, entitlementPolicy } from '../src/utils/entitlements.js'
import { normalizeBrandOverlay } from '../src/utils/brandOverlay.js'
import { liveConfiguration } from '../src/utils/liveControl.js'

export function validatePublication(kind, input) {
  if (kind==='productCriteria') { const value=productCriteria(input);return value&&{required:value.required} }
  if (kind==='brandReference') return normalizeBrandOverlay(input)
  if (kind==='profileAssets') return profileAssets(input)
  if (kind==='cardTemplates') return cardsStudio(input)
  if (kind==='liveControl') {
    const result = liveConfiguration(input)
    return result && { ...result, states:Object.fromEntries(result.cards.filter(row=>row.state).map(row=>[row.id,row.state])) }
  }
  if (kind!=='entitlements'||input?.schemaVersion!==1) return null
  if(Object.entries(ENTITLEMENT_BOUNDS).some(([key,[min,max]])=>input[key]!==undefined&&(!Number.isInteger(input[key])||input[key]<min||input[key]>max))) return null
  const result=entitlementPolicy(input)
  return result.vaultMiB>=result.documentMiB ? result : null
}

export async function handlePublishedSettings(req,res) {
  if(req.body?.kind==='appContent')return handleAppContentPublication(req,res)
  if(req.body?.kind==='siteContent')return handleSiteContentPublication(req,res)
  const staff=await requireStaff(req,'settings')
  if(!staff.ok)return res.status(staff.status).json({error:'تحتاج صلاحية تعديل الإعدادات.'})
  const {kind,value,version,baseVersion=''}=req.body||{}
  if(!['entitlements','liveControl','cardTemplates','productCriteria','profileAssets','brandReference'].includes(kind)|| (baseVersion&&!isSafeId(baseVersion)) || (version&&!isSafeId(version))) {
    return res.status(400).json({error:'طلب النشر غير صالح.'})
  }
  const account=getServiceAccount()
  if(!account)return res.status(503).json({error:'حفظ الإعدادات مش متاح حاليًا.'})
  // Which step failed. The catch used to swallow the cause, so a 503 from any stage looked the same.
  let stage='token'
  try{
    const root=`projects/${account.project_id}/databases/(default)/documents`
    const base='https://firestore.googleapis.com/v1/'+root
    const token=await getGoogleAccessToken(account,['https://www.googleapis.com/auth/datastore'])
    const headers={Authorization:'Bearer '+token,'Content-Type':'application/json'}
    let input=value,restoreDocument=null
    if(version){
      stage='restore'
      const published=await fetch(`${base}/settings/${kind}/versions/${version}`,{headers})
      if(!published.ok)return res.status(404).json({error:'النسخة مش موجودة.'})
      restoreDocument=await published.json()
      input=fromFsDoc(restoreDocument).value
      if(req.body.expectedRestoreValue!==undefined&&!samePublicationSnapshot(input,req.body.expectedRestoreValue))return res.status(409).json({error:'الإصدار المختار اتغير بعد المراجعة. ألغِ وحدّث السجل قبل الاسترجاع.'})
    }
    const normalized=validatePublication(kind,input)
    if(!normalized)return res.status(400).json({error:'راجع الحقول والحدود قبل النشر.'})
    stage='read'
    const current=await fetch(`${base}/settings/${kind}`,{headers})
    if(!current.ok&&current.status!==404)throw new Error('settings read '+current.status)
    const document=current.ok?await current.json():null
    if((document?fromFsDoc(document).version||'':'')!==baseVersion)return res.status(409).json({error:'فيه نسخة أحدث. حدّث الصفحة وراجعها قبل النشر.'})
    const id=randomUUID()
    const publishedAt=new Date().toISOString()
    const publicValue=kind==='cardTemplates'?{...normalized,templates:normalized.templates.filter(row=>row.published)}:kind==='profileAssets'?{...normalized,assets:normalized.assets.filter(row=>row.enabled)}:normalized
    stage='commit'
    const result=await fetch(base+':commit',{method:'POST',headers,body:JSON.stringify({writes:[
      ...(restoreDocument?[{verify:restoreDocument.name,currentDocument:{updateTime:restoreDocument.updateTime}}]:[]),
      partialUpdateWrite(`${root}/settings/${kind}`,{...publicValue,version:id,publishedAt},document?{updateTime:document.updateTime}:{exists:false}),
      partialUpdateWrite(`${root}/settings/${kind}/versions/${id}`,{value:normalized,publishedAt,by:staff.email,restoredFrom:version||''},{exists:false}),
      partialUpdateWrite(`${root}/auditLog/${id}`,{action:version?'restore_settings':'publish_settings',detail:kind,ts:publishedAt,by:staff.email},{exists:false})
    ]})})
    if(!result.ok)return res.status(409).json({error:'النشر ما اتأكدش. حدّث الصفحة وحاول تاني.'})
    return res.status(200).json({ok:true,version:id})
  }catch(e){
    const stageWord={token:'الاتصال بـ Google',restore:'قراءة النسخة',read:'قراءة الإعدادات الحالية',commit:'الكتابة'}[stage]||stage
    console.error('published_settings_failed',stage,String(e?.message||e))
    return res.status(503).json({error:`تعذر حفظ الإعدادات. (المرحلة: ${stageWord})`,stage})
  }
}
