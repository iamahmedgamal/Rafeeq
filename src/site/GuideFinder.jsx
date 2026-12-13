import { useState } from 'react'
import { Search, ArrowLeft, X } from 'lucide-react'
import { searchGuides } from './guideSearch.js'

const guides = [['دليل المواصلات','/transit/'], ...__RAFEEQ_GUIDES__]

export default function GuideFinder() {
  const [value, setValue] = useState('')
  const [limit, setLimit] = useState(5)
  const matches = searchGuides(guides, value)
  return <div className="rs-finder" role="search" aria-label="بحث في الأدلة">
    <label htmlFor="guide-search">بتدور على إيه؟</label>
    <div className="rs-find-field">
      <Search size={19} aria-hidden="true"/>
      <input id="guide-search" type="text" placeholder="جواز سفر، فيش، مدارس القاهرة…" maxLength={80}
        autoComplete="off" value={value} onChange={e=>{setValue(e.target.value);setLimit(5)}}
        onKeyDown={e=>{
          if(e.key==='Escape') setValue('')
          if(e.key==='Enter' && matches.length && !e.nativeEvent.isComposing) window.location.assign(matches[0].href)
        }} />
      {value && <button type="button" aria-label="مسح البحث" onClick={()=>{setValue('');document.getElementById('guide-search').focus()}}><X size={18}/></button>}
    </div>
    <div role="status">{value.trim() && (matches.length ? `عدد النتائج ${matches.length}` : 'ملقيناش نتيجة. جرّب كلمة تانية أو افتح دليل من اللي تحت.')}</div>
    {matches.slice(0, limit).map(({label,href})=><a href={href} key={href}>{label}<ArrowLeft size={16} aria-hidden="true"/></a>)}
    {matches.length>limit && <button type="button" onClick={()=>setLimit(limit+5)}>نتائج أكتر</button>}
  </div>
}
