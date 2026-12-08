import fs from 'node:fs'
import path from 'node:path'
import { PLAY_MEDICAL_IDS } from '../src/utils/playContent.js'

// The Play boundary for a public web bundle: family art, the Play policy pages and the Play wording.
// dropMedicalGuides is a separate switch because only the Play artifact must omit the medical guides.
// The Cloudflare landing is a website that hands out the full APK, so it keeps those six government
// paperwork pages: vite.config.js passes false for it and leaves the default for the Play build.
export function prunePlayPublic(out,{dropMedicalGuides=true}={}){
  const p=rel=>path.join(out,rel)
  const medical=dropMedicalGuides?PLAY_MEDICAL_IDS:[]
  const removed=['landing/screens/family.webp',...medical.map(id=>`services/${id}`)]
  for(const item of removed)fs.rmSync(p(item),{recursive:true,force:true})
  if(medical.length&&fs.existsSync(p('sitemap.xml')))fs.writeFileSync(p('sitemap.xml'),fs.readFileSync(p('sitemap.xml'),'utf8').split('\n').filter(line=>!medical.some(id=>line.includes(`/services/${id}/`))).join('\n'))
  // The services hub page is one <ul> of <li> entries: drop the medical entries, not just their directories.
  const idx=p('services/index.html')
  if(medical.length&&fs.existsSync(idx)){
    const html=fs.readFileSync(idx,'utf8')
    const pruned=html.split(/(?=<li>)/).filter(seg=>!medical.some(id=>seg.includes(`/services/${id}/`))).join('')
    fs.writeFileSync(idx,pruned)
  }
  // The messaging service worker must not route notifications to the family tab in the Play flavour.
  const sw=p('firebase-messaging-sw.js')
  if(fs.existsSync(sw))fs.writeFileSync(sw,fs.readFileSync(sw,'utf8').split('\n').filter(line=>!line.includes("tab=family")).join('\n'))
  // The Play wording stays in its own -play file, for the store listing link only. It is never copied over the page a
  // reader lands on: the site hands out the full APK, so /privacy, /delete-account and /official-sources must describe
  // what that build actually does (the vault, the family log, the medication reminders).
  if(fs.existsSync(p('manifest.json'))){const m=JSON.parse(fs.readFileSync(p('manifest.json'),'utf8'));m.description='دليل مصري مستقل للمعلومات الحكومية والمواصلات والمصحف ومواقيت الصلاة.';fs.writeFileSync(p('manifest.json'),JSON.stringify(m,null,2)+'\n')}
}
