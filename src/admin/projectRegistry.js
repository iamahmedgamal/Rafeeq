// Review-only navigation metadata. No host, credentials, data endpoints or role grants.
const entry=(id,name,ar,description,descriptionAr,sections,sectionsAr)=>Object.freeze({id,name,ar,description,descriptionAr,sections:Object.freeze(sections),sectionsAr:Object.freeze(sectionsAr),path:'/'+id,connected:id==='rafeeq'})
export const PROJECTS=Object.freeze([
 entry('rafeeq','Rafeeq','رفيق','Egyptian everyday services','خدمات الحياة اليومية في مصر',['Existing Rafeeq dashboard'],['لوحة تحكم رفيق الحالية']),
 entry('tellmetoo','TellMeToo','TellMeToo','Anonymous Q&A and creator safety','الأسئلة المجهولة وأمان صناع المحتوى',['Moderation','Safety configuration','Audit trail'],['مراجعة البلاغات','إعدادات الأمان','سجل التدقيق']),
 entry('kaffini','Kaffini','Kaffini','Food planning and recipes','تخطيط الوجبات والوصفات',['Recipe catalog','Food data review','Content quality'],['دليل الوصفات','مراجعة بيانات الطعام','جودة المحتوى']),
 entry('cvlineo','CVLineo','CVLineo','CV builder and document export','إنشاء السيرة الذاتية وتصديرها',['Templates','Export reliability','AI policy'],['القوالب','سلامة التصدير','سياسة المساعد الذكي']),
 entry('readvoxa','ReadVoxa','ReadVoxa','Offline document reader and narration','قارئ المستندات والصوت بدون إنترنت',['Reader reliability','OCR quality','Voice engine readiness'],['سلامة القارئ','جودة التعرف على النص','جاهزية محرك الصوت'])
])
export const DEFAULT_PROJECT=PROJECTS[0]
export function projectForPath(pathname){
 if(pathname==='/')return DEFAULT_PROJECT
 const path=typeof pathname==='string'&&pathname.endsWith('/')?pathname.slice(0,-1):pathname
 return PROJECTS.find(project=>project.path===path)||null
}
export function projectAccess(session,project){
 if(session?.loading)return 'loading'
 if(session?.error)return 'error'
 if(!session?.user?.uid||!session.user.emailVerified)return 'sign-in'
 if(!session.role)return 'denied'
 if(!project)return 'not-found'
 if(project.id==='rafeeq')return 'rafeeq'
 // Only navigation metadata, never connected project data. Rafeeq owner is NOT other-project admin.
 return session.role==='owner'?'unconnected':'denied'
}
export function visibleProjects(session){
 if(!session?.user?.uid||!session.user.emailVerified||!session.role||session.loading||session.error)return []
 return session.role==='owner'?PROJECTS:[DEFAULT_PROJECT]
}
export function hasProjectPath(pathname){return pathname!=='/'&&!!projectForPath(pathname)}
