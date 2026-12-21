import { serviceReviewStatus } from './serviceReviewStatus.js'
import { isValidHttpsUrl } from '../utils/dataValidation.js'
import { channelBadge } from '../utils/serviceTemplate.js'
import { mergeServiceCatalog } from '../utils/serviceCatalog.js'
const T=(lang,ar,en)=>lang==='en'?en:ar
export const EMPTY_SERVICE_FORM={name:'',nameEn:'',online:'',channel:'',channelNote:'',where:'',office:'',duration:'',warning:'',sourceNote:'',sources:'',options:'',docs:'',steps:'',fees:'',link:'',note:'',source:'',verdictLabel:'',verdictText:'',verdictSource:'',verdictsMore:''}
// The researched fields used to be a bundled layer the dashboard could not touch. They are catalogue fields now, and
// they are edited as text in the same shape the fee rows already use. Nothing is invented: a row whose label, amount,
// duration and channel are unchanged keeps the source and the state it already carried; a row that changed drops to
// unconfirmed and shows no price until it is sourced again.
const CHANNEL_IDS=['online','office','both']
export const channelCode=word=>CHANNEL_IDS.find(id=>channelBadge(id)===String(word||'').trim())||''
export const optionsText=options=>(Array.isArray(options)?options:[]).map(o=>[o&&o.label||'',o&&o.feeEgp==null?'':o.feeEgp,o&&o.duration||'',o&&channelBadge(o.channel)||''].join('|')).join('\n')
export const sourcesText=sources=>(Array.isArray(sources)?sources:[]).map(s=>[s&&s.label||'',s&&s.url||''].join('|')).join('\n')
export function optionLines(text,baseline=[],lang='ar'){
 const kept=Array.isArray(baseline)?baseline:[]
 return String(text||'').split('\n').map(v=>v.trim()).filter(Boolean).map(line=>{
  const [label,price,duration,channel]=line.split('|').map(v=>String(v??'').trim())
  if(!label)throw Error(T(lang,'كل نوع خدمة لازم يبدأ بالاسم.','Every service type must start with name.'))
  const fee=price===''?null:Number(price)
  if(price!==''&&!Number.isFinite(fee))throw Error(T(lang,'سعر نوع الخدمة لازم يكون رقم أو فاضي.','Service type price must be a number or empty.'))
  const id=channelCode(channel)
  const old=kept.find(o=>o&&o.label===label&&(o.feeEgp??null)===fee&&String(o.duration||'')===(duration||'')&&(o.channel||'')===(id||''))
  return old?{...old}:{label,feeEgp:fee,duration:duration||'',...(id?{channel:id}:{}),feeState:'unconfirmed'}
 })
}
export function sourceLines(text,baseline=[],lang='ar'){
 const kept=Array.isArray(baseline)?baseline:[]
 return String(text||'').split('\n').map(v=>v.trim()).filter(Boolean).map(line=>{
  const at=line.indexOf('|')
  const label=(at<0?'':line.slice(0,at)).trim(),url=(at<0?line:line.slice(at+1)).trim()
  if(!isValidHttpsUrl(url))throw Error(T(lang,'كل مصدر لازم رابط HTTPS صحيح.','Every source must be a correct HTTPS link.'))
  const old=kept.find(s=>s&&s.url===url)
  return old?{...old}:{label,url}
 })
}
// A fee row is either priced («الصحيفة المميكنة» + 42) or a verdict («مفيش تعريفة منشورة» + its sentence). This editor
// writes both shapes, so both have to pass this check: the save and the delete paths validate the record that is already
// stored, and a stored verdict row used to fail here - which left those records undeletable from the panel.
const validFeeRow=entry=>Boolean(entry)&&typeof entry==='object'&&!Array.isArray(entry)&&typeof entry.label==='string'&&(['string','number'].includes(typeof entry.price)||typeof entry.verdictText==='string')
export const validServiceEditorRow=row=>!row||typeof row==='object'&&!Array.isArray(row)&&['docs','steps','fees'].every(key=>row[key]===undefined||Array.isArray(row[key])&&(key==='fees'?row[key].every(validFeeRow):row[key].every(v=>typeof v==='string')))&&(row.documentKeys===undefined||Array.isArray(row.documentKeys)&&row.documentKeys.every(k=>typeof k==='string'))&&(row.options===undefined||Array.isArray(row.options)&&row.options.every(o=>o&&typeof o==='object'&&!Array.isArray(o)&&typeof o.label==='string'))&&(row.sources===undefined||Array.isArray(row.sources)&&row.sources.every(s=>s&&typeof s==='object'&&!Array.isArray(s)&&typeof s.url==='string'))&&(row.channel===undefined||['','online','office','both'].includes(row.channel))&&['name','nameEn','online','channel','channelNote','where','office','duration','warning','sourceNote','link','source','note'].every(key=>row[key]===undefined||typeof row[key]==='string')
// The fees box holds priced rows, one «label:price» per line. A row with no price is a verdict - «مفيش تعريفة منشورة»
// and the source it came from - and it is not editable here: it is shown read-only beside the box and carried through
// a save untouched. feeHasPrice is the one place that distinction is made, so the form, the draft and the safety check
// cannot disagree about which rows a person is editing.
const feeHasPrice=row=>Boolean(row)&&typeof row==='object'&&!Array.isArray(row)&&String(row.price??'').trim()!==''
const pricedFees=row=>Array.isArray(row?.fees)?row.fees.filter(feeHasPrice):[]
export const serviceVerdictFees=row=>Array.isArray(row?.fees)?row.fees.filter(entry=>!feeHasPrice(entry)):[]
export const servicePricedFeeCount=fees=>Array.isArray(fees)?fees.filter(feeHasPrice).length:0
const FEES_BOX_ROWS_MIN=3,FEES_BOX_ROWS_MAX=14
export const serviceFeesRows=text=>{
 const lines=String(text??'').split('\n').filter(line=>line.trim()!=='').length
 return Math.min(FEES_BOX_ROWS_MAX,Math.max(FEES_BOX_ROWS_MIN,lines))
}
// A verdict row the editor can name carries both a state and the sentence it stands for. Anything else that lacks a
// price is a shape nobody has taught this editor, so the record is refused rather than guessed at.
const nameableVerdict=row=>Boolean(row)&&typeof row==='object'&&typeof row.state==='string'&&row.state.trim()!==''&&typeof row.verdictText==='string'&&row.verdictText.trim()!==''
// validServiceEditorRow stays exactly as it was. This asks the narrower question the form actually needs answered:
// every row it will load must be editable, and every row it will not load must be a verdict it can name. A third
// shape is refused with the row's own label and what it was missing.
export function serviceEditorProblem(row,lang='ar'){
 const fees=row?.fees
 const priced=Array.isArray(fees)?fees.filter(feeHasPrice):fees
 if(!validServiceEditorRow({...row,fees:priced}))return T(lang,'السجل فيه بيانات غير مدعومة. مفيش تعديل قبل مراجعة البنية، علشان ما نفقدش بيانات.','Record has unsupported data. No editing before reviewing structure, so we do not lose data.')
 const unknown=(Array.isArray(fees)?fees:[]).filter(entry=>!feeHasPrice(entry)&&!nameableVerdict(entry))
 if(!unknown.length)return ''
 const bad=unknown[0]||{}
 const missing=[typeof bad.state!=='string'||!bad.state.trim()?T(lang,'حالة','state'):'',typeof bad.verdictText!=='string'||!bad.verdictText.trim()?T(lang,'نص حكم','verdict text'):''].filter(Boolean).join(T(lang,' و',' and '))
 return lang==='en'?`Fee row without price and not a known verdict: “${String(bad.label||'')}” missing ${missing||'data'}. No editing before it is fixed.`:`صف رسم من غير سعر ومش حكم معروف: «${String(bad.label||'')}» ناقص ${missing||'بيانات'}. مفيش تعديل قبل ما يتصلح.`
}
// What the editor shows is what the screen shows: the row it edits is the merged row, so a fees replacement the merge
// refused cannot be invisible here while the built-in prices are what a reader sees.
export function serviceEditorBaseline(builtinRow,remoteData){
 if(!builtinRow)return null
 if(!remoteData||typeof remoteData!=='object'||Array.isArray(remoteData))return {...builtinRow}
 // A record's id is the document's name in the collection, and the stored fields do not have to repeat it. The merge
 // matches a stored row to its built-in row by id, so a document without one matched nothing and the editor was handed
 // the built-in row alone: the record's own cloud rows vanished from the form, and the save that followed was refused
 // for a fee nobody had touched. Naming the document here is what makes the editor edit the record on screen.
 const remote=Object.hasOwn(remoteData,'id')?remoteData:{...remoteData,id:builtinRow.id}
 return mergeServiceCatalog([builtinRow],[remote])[0]||{...builtinRow}
}

// The dashboard holds a row's id beside its stored fields, and a stored document does not have to repeat it. Anything
// that reads a stored row as a record has to name the id back, or the row looks like a record with no identity.
export const storedRecordDocs=rows=>(Array.isArray(rows)?rows:[]).filter(row=>row&&row.data).map(row=>({...row.data,id:row.id}))
// A verdict row («مفيش تعريفة منشورة») is edited in its own three fields, not in the priced box, so the form loads it
// from the row the record already carries. Only the first one is loaded: the editor writes one verdict per save.
const verdictRowsOf=row=>(Array.isArray(row?.fees)?row.fees:[]).filter(entry=>entry&&typeof entry==='object'&&!Array.isArray(entry)&&String(entry.price??'').trim()==='')
const firstVerdict=row=>verdictRowsOf(row)[0]||null
const verdictLine=row=>[String(row?.label||''),String(row?.verdictText||''),String(row?.source||row?.sourceUrl||row?.verdictSource||'')].join(' | ')
export const serviceForm=row=>{const verdict=firstVerdict(row);return Object.fromEntries(Object.keys(EMPTY_SERVICE_FORM).map(key=>[key,key==='fees'?pricedFees(row).map(f=>`${f.label}:${f.price}`).join('\n'):key==='verdictLabel'?verdict?.label||'':key==='verdictText'?verdict?.verdictText||'':key==='verdictSource'?verdict?.source||verdict?.sourceUrl||verdict?.verdictSource||'':key==='verdictsMore'?verdictRowsOf(row).slice(1).map(verdictLine).join('\n'):key==='options'?optionsText(row?.options):key==='sources'?sourcesText(row?.sources):['docs','steps'].includes(key)?(row?.[key]||[]).join('\n'):key==='source'?row?.contentEdit?.sourceUrl||row?.contentEdit?.source||row?.source||'':row?.[key]||'']))}
// Firestore returns map fields in a different order from one read to the next (a plain read and a transaction read
// of the same unchanged doc differ), so compare with sorted keys. Arrays keep their order.
const stable=value=>JSON.stringify(value,(_key,item)=>item&&typeof item==='object'&&!Array.isArray(item)?Object.fromEntries(Object.keys(item).sort().map(key=>[key,item[key]])):item)
export const sameService=(a,b)=>stable(a)===stable(b)
export function serviceDraft(form,baseline=null,now=new Date().toISOString(),passThrough=[],lang='ar'){
 // The baseline is the merged row, so it can hold a verdict row the box does not edit. The narrower question is the
 // one to ask here too: everything the save will load must be editable, and everything it will not load must be a
 // verdict it can name. validServiceEditorRow itself is unchanged.
 const baselineProblem=serviceEditorProblem(baseline,lang)
 if(baselineProblem)throw Error(baselineProblem)
 const value=Object.fromEntries(Object.keys(EMPTY_SERVICE_FORM).map(key=>[key,String(form[key]??'').trim()]))
 if(!value.name||!value.source||value.name.length>300||value.nameEn.length>300||value.source.length>600||value.note.length>2000||value.online.length>2000||[value.channelNote,value.where,value.office,value.duration,value.warning,value.sourceNote].some(v=>v.length>600))throw Error(T(lang,'اكتب اسم الخدمة ومصدرها، وراجع طول النصوص.','Write service name and source, and review text lengths.'))
 if(value.link&&!isValidHttpsUrl(value.link))throw Error(T(lang,'الرابط لازم يبقى HTTPS صح، أو سيبه فاضي.','Link must be correct HTTPS, or leave it empty.'))
 const lines=text=>text.split('\n').map(v=>v.trim()).filter(Boolean)
 const docs=lines(value.docs),steps=lines(value.steps),feeLines=lines(value.fees)
 if([...docs,...steps,...feeLines,...lines(value.options),...lines(value.sources)].some(v=>v.length>1000)||Math.max(docs.length,steps.length,feeLines.length,lines(value.options).length,lines(value.sources).length)>60)throw Error(T(lang,'كل قائمة لحد60سطر، والسطر لحد1000حرف.','Each list up to 60 lines, line up to 1000 characters.'))
 const pricedBaseline=pricedFees(baseline)
 // The split is on the last colon, because a label can carry one: the built-in income-tax row «... جنيه: الضريبة ٢٥٪ ...»
 // would otherwise be read as a shorter label with the rest of its own text for a price, and saving an untouched record
 // would rewrite a sourced row. The price is the last segment, the label is everything before it.
 const fees=feeLines.map((line,index)=>{const split=line.lastIndexOf(':');if(split<1||!line.slice(split+1).trim())throw Error(T(lang,'كل رسم لازم يكون البند:السعر، من غير سطر ناقص.','Every fee must be item:price, no incomplete line.'))
 const label=line.slice(0,split).trim(),price=line.slice(split+1).trim(),old=pricedBaseline[index]
 // 21 Dec 2026 (Ahmed): a preserved row keeps its own state, but a row that has none must not come back stateless - an
 // amount with no badge and no sentence reads exactly like a verified price. Every state the screen knows is spelled
 // out here; anything else falls back to the one honest default.
 const KEPT_STATES=['current','stale_read','archived','not_published','no_fee_by_nature','unreadable','reported','undated','conflict','unconfirmed']
 const keptState=old=>KEPT_STATES.includes(old?.state)?old.state:'unconfirmed'
 return old&&old.label===label&&String(old.price)===price?{...old,state:keptState(old)}:{...(old?.label===label?old:{}),label,price,state:keptState(old)} })
 // A verdict row is a claim, so it is authored here in its own fields: a label, the sentence a person will read, and a
 // source someone can open. Without all three it is not written at all - a verdict with no source is an opinion, and a
 // verdict with no sentence is a blank where the user expects an answer.
 const verdictLabel=value.verdictLabel,verdictText=value.verdictText,verdictSource=value.verdictSource
 // The rows the record already holds. A caller that hands them in names them; otherwise the baseline is the record, so
 // its own verdict rows stand in and an untouched save stays untouched.
 const verdictPool=(Array.isArray(passThrough)&&passThrough.some(entry=>entry&&!feeHasPrice(entry)))?passThrough:(Array.isArray(baseline?.fees)?baseline.fees:[])
 const authoredVerdicts=[]
 const authorVerdict=(label,text,source,where)=>{
  if(!label)throw Error(lang==='en'?`${where}must have an item, like “card fee”.`:`${where}لازم يبقى له بند، زي «رسم البطاقة».`)
  if(!text)throw Error(lang==='en'?`${where}write the sentence user will read.`:`${where}اكتب الجملة اللي المستخدم هيقراها.`)
  if(text.length>600)throw Error(lang==='en'?`${where}sentence too long; keep it under 600 characters.`:`${where}الجملة طويلة؛ خليها أقل من 600 حرف.`)
  if(!isValidHttpsUrl(source))throw Error(lang==='en'?`${where}verdict without source is not a verdict: HTTPS link you can open required.`:`${where}الحكم من غير مصدر مش حكم: لازم رابط HTTPS تقدر تفتحه.`)
  const previousVerdict=verdictPool.find(entry=>entry&&!feeHasPrice(entry)&&String(entry.label||'')===label)
  // A row nobody edited is the row that was already stored, kept as it is: re-shaping it here would drop the fields the
  // record carries (when it was read, whether the page answered) and turn an untouched save into an edit.
  // The screen reads a row's page from source first, so that is where the link goes: sourceUrl is the older spelling.
  const untouched=previousVerdict&&String(previousVerdict.verdictText||'')===text&&String(previousVerdict.source||previousVerdict.sourceUrl||'')===source
  authoredVerdicts.push(untouched?{...previousVerdict}:{...(previousVerdict||{}),label,price:'',state:'not_published',verdictText:text,source})
 }
 if(verdictLabel||verdictText||verdictSource)authorVerdict(verdictLabel,verdictText,verdictSource,T(lang,'الحكم ','Verdict '))
 // More than one verdict per record: a service can publish two different "no tariff here" answers - one for the
 // office channel, one for the online one - and the panel has to be able to write both. One line per verdict, the
 // same label | sentence | source the fields above hold, so the second is authored under the same rules as the first.
 for(const [index,line] of String(value.verdictsMore||'').split('\n').map(l=>l.trim()).filter(Boolean).entries()){
  const parts=line.split('|').map(part=>part.trim())
  if(parts.length!==3)throw Error(lang==='en'?`Additional verdict number ${index+2} must be “item | sentence | source link”.`:`الحكم الإضافي رقم ${index+2} لازم يبقى «بند | جملة | رابط مصدر».`)
  authorVerdict(parts[0],parts[1],parts[2],lang==='en'?`Additional verdict number ${index+2}: `:`الحكم الإضافي رقم ${index+2}: `)
 }
 const seenLabels=new Set()
 for(const row of authoredVerdicts){
  if(seenLabels.has(row.label))throw Error(lang==='en'?`Verdict “${row.label}” written twice.`:`الحكم «${row.label}» مكتوب مرتين.`)
  seenLabels.add(row.label)
 }
 // Which stored verdicts the screen is still showing: the first one in the three fields, the rest as box lines. A
 // verdict whose line a person deleted is not shown, so it is not kept - deleting the line is how a stored verdict is
 // removed, and before this the row came back on every save and the screen could not take one away at all.
 const shownVerdictLabels=new Set([String(verdictLabel||'').trim(),...String(value.verdictsMore||'').split('\n').map(l=>l.split('|')[0].trim())].filter(Boolean))
 // Verdict rows the form did not author are carried through untouched, exactly as they arrived - as long as the screen
 // still shows them.
 const keptVerdicts=verdictPool.filter(entry=>entry&&!feeHasPrice(entry)&&!seenLabels.has(String(entry.label||''))&&shownVerdictLabels.has(String(entry.label||'')))
 const feesWithVerdicts=[...fees,...keptVerdicts,...authoredVerdicts]
 const options=optionLines(value.options,baseline?.options,lang),sources=sourceLines(value.sources,baseline?.sources,lang)
 const patch={...value,docs,steps,fees:feesWithVerdicts}
 delete patch.options
 delete patch.sources
 // The verdict fields are the editor's way of writing one fee row, not fields of the service.
 delete patch.verdictLabel
 delete patch.verdictText
 delete patch.verdictSource
 delete patch.verdictsMore
 if(value.options||Array.isArray(baseline?.options))patch.options=options
 if(value.sources||Array.isArray(baseline?.sources))patch.sources=sources
 // The marker is a person's decision to replace priced rows the merge would otherwise protect. It never counts as a
 // substantive edit by itself, so ticking it without changing a row is not a change.
 // Taking every price away is a replacement, and the merge refuses a record that swaps prices for a verdict unless a
 // person said so. Saying it here, beside the box, beats a refused record after the save.
 if(baseline&&servicePricedFeeCount(baseline.fees)>0&&!fees.length&&form.feesReplaced!==true)throw Error(T(lang,'مسحت كل الصفوف المسعّرة. لو الحكم هو اللي المفروض يظهر بدلها، علّم على «استبدال الصفوف المسعّرة»؛ لو مش قاصد، رجّع الصفوف.','You deleted all priced rows. If verdict should show instead, tick “Replace priced rows”; if unintended, restore rows.'))
 if(form.feesReplaced===true)patch.feesReplaced=true
 // A field the row never had and the editor left empty is not written at all, so an empty box never becomes a
 // dashboard value that hides the sourced research underneath it.
 ;['nameEn','channel','channelNote','where','office','duration','warning','sourceNote'].forEach(k=>{if(value[k]===''&&baseline?.[k]===undefined)delete patch[k]})
 // Fees are compared on the priced rows alone, because the verdict rows are carried and not edited here.
 const changed=Object.keys(patch).filter(k=>k!=='fees'&&k!=='feesReplaced'&&k!=='verdictLabel'&&k!=='verdictText'&&k!=='verdictSource'&&k!=='verdictsMore'&&!sameService(patch[k],k==='source'?(baseline?.contentEdit?.sourceUrl||baseline?.contentEdit?.source||baseline?.source||''):baseline?.[k]??(['docs','steps','options','sources'].includes(k)?[]:'')))
 if(!sameService(fees,pricedBaseline))changed.push('fees')
 // A verdict that is the same as the one already stored is not an edit, so ticking nothing and saving nothing stays a no-op.
 // Compared against every verdict the record holds, not only the ones still shown, so taking a verdict away is an edit.
 const storedVerdicts=verdictPool.filter(entry=>entry&&!feeHasPrice(entry))
 const authoredKeys=new Set(authoredVerdicts.map(row=>JSON.stringify([row.label,row.verdictText,row.source||row.sourceUrl||'',row.state])))
 const storedKeys=new Set(storedVerdicts.map(row=>JSON.stringify([row.label,row.verdictText,row.source||row.sourceUrl||'',row.state])))
 if(authoredKeys.size!==storedKeys.size||[...authoredKeys].some(key=>!storedKeys.has(key)))changed.push('fees')
 if(baseline)delete patch.source
 if(changed.includes('docs'))patch.documentKeys=serviceDocumentKeys(baseline,docs)
 if(!changed.length)return null
 // A fee is money-facing. His rule is that a price carries a sourced verdict, and an unsure price is left out rather
 // than guessed, so setting or changing a fee - in the fee rows or in an option's price - needs a link someone can
 // open. This is the same refusal the verified tariff path already makes. A note that is not a link stays text: a dead
 // link built from prose is worse than no link, and a non-money edit is not blocked by this.
 // The link counts in either place a staff member would put it: the service's own source list, which is preferred
 // because it is the list the screen shows, or the source field on this edit. A source list line that is not a link
 // is refused by sourceLines before this runs. Neither place holding a link means the price has nothing behind it.
 // A verdict row carries its own source on the row, so that link counts too: it is the link the user will see under
 // the sentence, and requiring a second one elsewhere would be asking for the same thing twice.
 const linkedSource=sources.map(entry=>entry&&entry.url).find(url=>isValidHttpsUrl(url))||(isValidHttpsUrl(value.source)?value.source:'')||(authoredVerdicts.map(row=>row.source).find(url=>isValidHttpsUrl(url))||'')
 if((changed.includes('fees')||changed.includes('options'))&&!linkedSource)throw Error(T(lang,'تعديل سعر أو رسم محتاج رابط HTTPS للمصدر. حطه في قائمة المصادر أو في خانة المصدر، أو سيب السعر زي ما هو.','Price or fee edit needs HTTPS source link. Put it in sources list or source field, or leave price as is.'))
 const scopes={fees:['fees','current-tariff'],docs:['docs','general-passport-documents','renewal-specific-documents','in-person-docs','online-docs'],steps:['steps','notary-steps','online-process','in-person-route'],online:['online','online-conditions','online-copy-conditions'],link:['online'],name:[],source:[],note:[],nameEn:['nameEn'],channel:['channel','online-conditions'],channelNote:['channelNote'],where:['where'],office:['office'],duration:['duration'],warning:['warning'],sourceNote:['sourceNote'],sources:['sources'],options:['options']}
 // A broad form edit cannot claim to verify any previously scoped content. Preserve
 // old provenance but invalidate its scope, including specialized field labels.
 const oldChecked=Array.isArray(baseline?.checkedFields)?baseline.checkedFields:[]
 const substantive=changed.length>0
 const invalidated=substantive?oldChecked:[]
 patch.checkedFields=substantive?[]:oldChecked
 patch.unresolvedFields=[...new Set([...(Array.isArray(baseline?.unresolvedFields)?baseline.unresolvedFields:[]),...invalidated,...changed.flatMap(k=>scopes[k]||[])])]
 // The other manual-edit editors (family guide, transit hubs, buses, intercity) record their source as sourceUrl and
 // render it as a link. Writing only free text here meant a source nobody downstream could open, and reopening this
 // editor read back an empty field. A real link goes in sourceUrl; a note that is not a link stays text only.
 patch.contentEdit={recordedAt:now,source:value.source,...(linkedSource?{sourceUrl:linkedSource}:{}),verification:'unconfirmed',fields:changed}
 return {patch,changed}
}

export function serviceDocumentKeys(baseline,nextDocs){
 const old=baseline?.docs||[],used=new Set(),oldKeys=baseline?.documentKeys||[]
 return nextDocs.map(text=>{const index=old.findIndex((entry,i)=>entry===text&&!used.has(i));if(index>=0){used.add(index);return oldKeys[index]??String(index)}
 // New item identities never reuse legacy index keys or another current item.
 return 'doc-'+globalThis.crypto.randomUUID()
 })
}

// Preserve absence separately from effective display. A bundled row is not a
// remote document until its reviewed transaction creates that single override.
export function serviceEditorCatalog(builtin,remote){
 const byId=new Map(remote.map(row=>[row.id,row.data]))
 return [...builtin.map(row=>({id:row.id,data:byId.get(row.id)??null,effective:{...row,...(byId.get(row.id)||{})}})),...remote.filter(row=>!builtin.some(base=>base.id===row.id)).map(row=>({...row,effective:{...row.data}}))]
}
export function filterServiceEditorRows(rows,search='',scope='all'){
 const normalize=value=>String(value).normalize('NFKD').replace(/[\u064b-\u065f\u0670]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').toLowerCase().trim()
 const needle=normalize(search)
 return rows.filter(row=>(scope==='all'||(scope==='remote'?row.data!==null:row.data===null))&&normalize(row.id+' '+row.effective.name).includes(needle))
}

// Oldest-checked first: services never checked (days 9999) lead, so the sweep targets the stale ones.
export function sortServiceEditorRows(rows,order='default',now=Date.now()){
 if(order!=='oldest')return rows
 return [...rows].map((row,i)=>({row,i,days:serviceReviewStatus(row.effective,now).days})).sort((a,b)=>b.days-a.days||a.i-b.i).map(x=>x.row)
}
