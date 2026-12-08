// Review-only bounded sample. No content mutation, sanctions, publishing or claims of guilt.
export const MODERATION_SAMPLE_LIMIT=80
const normalized=value=>String(value||'').normalize('NFKC').toLowerCase().replace(/\s+/gu,' ').trim().slice(0,4000)
export function reviewCommunitySample(posts,reports){
 const groups=new Map(),candidates=new Map()
 const flag=(id,reason,reportId)=>{if(!id)return;const row=candidates.get(id)||{postId:id,reasons:[],reportIds:[]};if(!row.reasons.includes(reason))row.reasons.push(reason);if(reportId&&!row.reportIds.includes(reportId))row.reportIds.push(reportId);candidates.set(id,row)}
 for(const post of posts){
  if(post.deleted||post.hidden||post.status==='deleted')continue
  const text=normalized(post.body||post.text)
  if(text.length<40)continue
  const previous=groups.get(text)
  if(previous){flag(previous,'duplicate_text_sample');flag(post.id,'duplicate_text_sample')}
  else groups.set(text,post.id)
 }
 for(const report of reports){
  if(report.status==='resolved'||report.status==='dismissed')continue
  // Do not conflate comments with their parent post or guess missing target identity.
  if(report.targetType!=='post'||!report.postId)continue
  flag(report.postId,['personal_info','abuse'].includes(report.reason)?'member_safety_report':'member_report',report.id)
 }
 const rows=[...candidates.values()].sort((a,b)=>Number(b.reasons.includes('member_safety_report'))-Number(a.reasons.includes('member_safety_report'))||b.reportIds.length-a.reportIds.length||a.postId.localeCompare(b.postId))
 return {candidates:rows.slice(0,40),summary:{postsSampled:posts.length,reportsSampled:reports.length,candidateCount:rows.length,candidatesShown:Math.min(rows.length,40),note:'عينة يدوية محدودة من أحدث 80 منشور و80 بلاغ، مش مراجعة كاملة ولا حكم على المحتوى. مفيش حذف أو حظر أو نشر. أسباب الاشتباه تحتاج مراجعة المشرف.'}}
}
