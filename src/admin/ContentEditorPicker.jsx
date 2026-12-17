import {useEffect,useId,useState} from 'react'
import {CONTENT_EDITOR_CHOICES,CONTENT_EDITOR_GROUPS,contentEditorMatches} from './contentEditorChoices.js'
import {subscribeContentSearch,takePendingContentSearch} from './contentSearchHandoff.js'
import {inputCls} from './ui'
import {adminDir,adminText} from './adminI18n.js'
export default function ContentEditorPicker({value,disabled,onChange,lang='ar'}){
 const at=(ar,vars)=>adminText(lang,ar,vars)

 const [search,setSearch]=useState(()=>takePendingContentSearch()),id=useId(),matches=contentEditorMatches(search),selected=CONTENT_EDITOR_CHOICES.find(row=>row[0]===value),selectedHidden=selected&&!matches.some(row=>row[0]===value)
 useEffect(()=>subscribeContentSearch(text=>setSearch(text)),[])
 return <section dir={adminDir(lang)} className="space-y-3 rounded-xl border border-line bg-white p-4 dark:border-night-line dark:bg-night-2" aria-label={at('اختيار محرر المحتوى')}>
 <label className="grid gap-1 text-xs font-bold" htmlFor={id}>{at('ابحث عن محرر المحتوى')}<input id={id} type="search" className={inputCls} disabled={disabled} value={search} onChange={e=>setSearch(e.target.value)} placeholder={at('مثال: رسوم، مكاتب، تأشيرات، مدارس')}/></label>
 <p role="status" className="text-xs leading-6">{search?at('{n} نتيجة من {total} محرر.',{n:matches.length,total:CONTENT_EDITOR_CHOICES.length}):at('{total} محرر في {groups} مجموعات.',{total:CONTENT_EDITOR_CHOICES.length,groups:CONTENT_EDITOR_GROUPS.length})}{!matches.length&&at(' مفيش نتيجة. غيّر كلمات البحث.')}{at(' البحث لا يغير المحرر المفتوح أو مسودته.')}</p>
 <label className="grid gap-1 text-xs font-bold">{at('مجموعة المحتوى')}<select aria-label={at('مجموعة المحتوى')} className={inputCls} disabled={disabled} value={value} onChange={e=>onChange(e.target.value)}>
 {selectedHidden&&<optgroup label={at('المحرر المفتوح، خارج نتائج البحث')}><option value={selected[0]}>{at(selected[1])}</option></optgroup>}
 {CONTENT_EDITOR_GROUPS.map(([key,label])=>{const rows=matches.filter(row=>row[2]===key);return rows.length?<optgroup key={key} label={at(label)}>{rows.map(([key,title])=><option key={key} value={key}>{at(title)}</option>)}</optgroup>:null})}
 </select></label>
 <p className="text-xs leading-6 text-slate-600 dark:text-slate-300">{at('المفتوح الآن: {name}. التعديل للحقول التي يدعمها كل محرر فقط، مش كل بيانات التطبيق. تغيير المحرر يطلب تأكيد ترك أي مسودة.',{name:selected?at(selected[1]):value})}</p>
 </section>
}
