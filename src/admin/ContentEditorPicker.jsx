import {useEffect,useId,useState} from 'react'
import {CONTENT_EDITOR_CHOICES,CONTENT_EDITOR_GROUPS,contentEditorMatches} from './contentEditorChoices.js'
import {subscribeContentSearch,takePendingContentSearch} from './contentSearchHandoff.js'
import {inputCls} from './ui'
export default function ContentEditorPicker({value,disabled,onChange}){
 const [search,setSearch]=useState(()=>takePendingContentSearch()),id=useId(),matches=contentEditorMatches(search),selected=CONTENT_EDITOR_CHOICES.find(row=>row[0]===value),selectedHidden=selected&&!matches.some(row=>row[0]===value)
 useEffect(()=>subscribeContentSearch(text=>setSearch(text)),[])
 return <section className="space-y-3 rounded-xl border border-line bg-white p-4 dark:border-night-line dark:bg-night-2" aria-label="اختيار محرر المحتوى">
 <label className="grid gap-1 text-xs font-bold" htmlFor={id}>ابحث عن محرر المحتوى<input id={id} type="search" className={inputCls} disabled={disabled} value={search} onChange={e=>setSearch(e.target.value)} placeholder="مثال: رسوم، مكاتب، تأشيرات، مدارس"/></label>
 <p role="status" className="text-xs leading-6">{search?`${matches.length} نتيجة من ${CONTENT_EDITOR_CHOICES.length} محرر.`:`${CONTENT_EDITOR_CHOICES.length} محرر في ${CONTENT_EDITOR_GROUPS.length} مجموعات.`}{!matches.length&&' مفيش نتيجة. غيّر كلمات البحث.'} البحث لا يغير المحرر المفتوح أو مسودته.</p>
 <label className="grid gap-1 text-xs font-bold">مجموعة المحتوى<select aria-label="مجموعة المحتوى" className={inputCls} disabled={disabled} value={value} onChange={e=>onChange(e.target.value)}>
 {selectedHidden&&<optgroup label="المحرر المفتوح، خارج نتائج البحث"><option value={selected[0]}>{selected[1]}</option></optgroup>}
 {CONTENT_EDITOR_GROUPS.map(([key,label])=>{const rows=matches.filter(row=>row[2]===key);return rows.length?<optgroup key={key} label={label}>{rows.map(([key,title])=><option key={key} value={key}>{title}</option>)}</optgroup>:null})}
 </select></label>
 <p className="text-xs leading-6 text-slate-600 dark:text-slate-300">المفتوح الآن: {selected?.[1]||value}. التعديل للحقول التي يدعمها كل محرر فقط، مش كل بيانات التطبيق. تغيير المحرر يطلب تأكيد ترك أي مسودة.</p>
 </section>
}
