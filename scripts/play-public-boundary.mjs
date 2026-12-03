import fs from 'node:fs'
import path from 'node:path'
import { PLAY_MEDICAL_IDS } from '../src/utils/playContent.js'

export function prunePlayPublic(out){
  const p=rel=>path.join(out,rel)
  const removed=['landing/screens/family.webp',...PLAY_MEDICAL_IDS.map(id=>`services/${id}`)]
  for(const item of removed)fs.rmSync(p(item),{recursive:true,force:true})
  if(fs.existsSync(p('sitemap.xml')))fs.writeFileSync(p('sitemap.xml'),fs.readFileSync(p('sitemap.xml'),'utf8').split('\n').filter(line=>!PLAY_MEDICAL_IDS.some(id=>line.includes(`/services/${id}/`))).join('\n'))
  // The services hub page is one <ul> of <li> entries: drop the medical entries, not just their directories.
  const idx=p('services/index.html')
  if(fs.existsSync(idx)){
    const html=fs.readFileSync(idx,'utf8')
    const pruned=html.split(/(?=<li>)/).filter(seg=>!PLAY_MEDICAL_IDS.some(id=>seg.includes(`/services/${id}/`))).join('')
    fs.writeFileSync(idx,pruned)
  }
  // The messaging service worker must not route notifications to the family tab in the Play flavour.
  const sw=p('firebase-messaging-sw.js')
  if(fs.existsSync(sw))fs.writeFileSync(sw,fs.readFileSync(sw,'utf8').split('\n').filter(line=>!line.includes("tab=family")).join('\n'))
  // Old internal URLs must never show the full-flavour policy or reference list.
  for(const [oldName,playName] of [['privacy.html','privacy-play.html'],['delete-account.html','delete-account-play.html'],['official-sources.html','official-sources-play.html']]){
    fs.copyFileSync(p(playName),p(oldName))
  }
  if(fs.existsSync(p('manifest.json'))){const m=JSON.parse(fs.readFileSync(p('manifest.json'),'utf8'));m.description='دليل مصري مستقل للمعلومات الحكومية والمواصلات والمصحف ومواقيت الصلاة.';fs.writeFileSync(p('manifest.json'),JSON.stringify(m,null,2)+'\n')}
}
