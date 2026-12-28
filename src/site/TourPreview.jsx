import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, ArrowRightLeft, Bookmark, BookOpen, Landmark, MapPin, ScanLine, Search, Train, Wallet, LayoutGrid } from 'lucide-react'
import { deviceKind, tourPath, tours } from './featureTours.js'
import './tour.css'

// Deliberately self contained. The sample state dies with the page. No lookup,
// camera access, storage, analytics, account or application records are involved.
const icons = { trains: Train, metro: MapPin, paperwork: Landmark, expenses: Wallet, prayer: BookOpen, products: ScanLine, home: LayoutGrid }
const digits = value => value.replace(/[٠-٩۰-۹]/g, digit => String(digit.charCodeAt(0) & 15))

function Paperwork({ tx }) {
  const [query, setQuery] = useState('')
  const items = [
    tx('بطاقة الرقم القومي', 'ID card'),
    tx('جواز السفر', 'Passport'),
    tx('شهادة الميلاد', 'Birth certificate'),
  ]
  const normalize = value => value.trim().toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه')
  const hits = items.filter(name => normalize(name).includes(normalize(query)))
  return <>
    <label className="rt-field"><Search size={18} aria-hidden="true" />
      <input value={query} onChange={e => setQuery(e.target.value)} maxLength={32} autoComplete="off"
        aria-label={tx('دوّر في الأمثلة', 'Search the examples')} placeholder={tx('جرّب تكتب «بطاقة»', 'Try typing “card”')} />
    </label>
    <div aria-live="polite">
      {hits.map(name => <details className="rt-row" key={name}>
        <summary>{name}</summary>
        <p>{tx('في التطبيق هتلاقي خطوات الإجراء والأوراق المطلوبة. اتأكد من الجهة المختصة قبل ما تنزل.', 'The app lists documents and steps. Check with the relevant authority before visiting.')}</p>
      </details>)}
      {!hits.length && <p>{tx('جرّب بطاقة أو جواز أو شهادة. دي أمثلة بس.', 'Try card, passport or birth. These are samples only.')}</p>}
    </div>
  </>
}

function Journey({ tx, metro }) {
  const [reverse, setReverse] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const ends = metro ? [tx('محطة البداية','First stop'), tx('محطة الوصول','Last stop')] : [tx('القاهرة', 'Cairo'), tx('الإسكندرية', 'Alexandria')]
  if (reverse) ends.reverse()
  return <>
    <div className="rt-track" aria-live="polite">
      <div>{ends[0]}</div>
      {expanded && <div className="rt-middle">{metro ? tx('تبديل تجريبي','Sample interchange') : tx('محطة في الطريق','Intermediate stop')}</div>}
      <div>{ends[1]}</div>
      <button type="button" onClick={() => setReverse(!reverse)} aria-label={tx('اعكس الاتجاه','Reverse direction')}><ArrowRightLeft size={18} aria-hidden="true" /></button>
    </div>
    <button type="button" className="rt-action" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
      {expanded ? tx('اخفي التفاصيل', 'Hide details') : tx('شوف المسار', 'Show route')}
    </button>
    <p>{metro ? tx('المحطات دي للتوضيح بس. اختار محطاتك من التطبيق.', 'These stops are illustrative. Choose actual stops in the app.') : tx('ده مثال للعرض. راجع الموعد والتذكرة مع السكة الحديد.', 'Illustration only. Confirm times and tickets with the railway.')}</p>
  </>
}

function Expenses({ tx }) {
  const [amount, setAmount] = useState('35')
  const [category, setCategory] = useState(0)
  const [total, setTotal] = useState(0)
  const categories = [tx('أكل','Food'), tx('مواصلات','Travel')]
  const valid = /^\d{1,5}$/.test(amount) && Number(amount) > 0
  return <>
    <p>{tx('إجمالي المثال', 'Sample total')}</p>
    <strong className="rt-total" aria-live="polite">{total} {tx('ج.م','EGP')}</strong>
    <div className="rt-sum">
      <input aria-label={tx('المبلغ بالجنيه','Amount in EGP')} placeholder={tx('المبلغ','Amount')} inputMode="numeric" value={amount} maxLength={5} autoComplete="off" onChange={e => setAmount(digits(e.target.value))} />
      <select aria-label={tx('التصنيف','Category')} value={category} onChange={e=>setCategory(Number(e.target.value))}>{categories.map((name,i)=><option key={name} value={i}>{name}</option>)}</select>
    </div>
    {amount && !valid && <p role="alert">{tx('اكتب رقم صحيح أكبر من 0.', 'Enter a positive whole number.')}</p>}
    <button type="button" className="rt-action" disabled={!valid} onClick={()=>{setTotal(total+Number(amount));setAmount('')}}>{tx('ضيف مصروف', 'Add expense')} · {categories[category]}</button>
    <button className="rt-link" type="button" onClick={()=>{setAmount('35');setTotal(0);setCategory(0)}}>{tx('ابدأ من الأول','Start over')}</button>
  </>
}

function Products({ tx }) {
  const [scanned,setScanned] = useState(false)
  return <>
    <div className="rt-code" aria-hidden="true">{Array.from({length: 31}, (_,i)=><i key={i}/>)}</div>
    <button type="button" className="rt-action" onClick={()=>setScanned(!scanned)}>{scanned ? tx('جرّب تاني','Try again') : tx('جرّب مسح الباركود','Simulate a scan')}</button>
    <p aria-live="polite">{scanned ? tx('عصير برتقال تجريبي · بديل في المثال: عصير مانجو. مفيش تقييم لعلامة تجارية هنا.', 'Sample orange juice. Example alternative: mango juice. No brand is evaluated here.') : tx('الكاميرا مش هتفتح. ده مثال بس.','This example does not open your camera.')}</p>
  </>
}

function BookmarkDemo({ tx }) {
  const [page,setPage] = useState(1)
  const [saved,setSaved] = useState(null)
  return <>
    <div className="rt-pages">
      {[1,2,3].map(n=><button type="button" key={n} aria-pressed={n===page} onClick={()=>setPage(n)}>{n===saved && <Bookmark size={16} aria-hidden="true" />}{tx('صفحة','Page')} {n}</button>)}
    </div>
    <button type="button" className="rt-action" onClick={()=>setSaved(page)}>{tx('حط علامة هنا','Bookmark this page')}</button>
    <div aria-live="polite">{saved ? <button type="button" className="rt-link" onClick={()=>setPage(saved)}>{tx('ارجع لصفحة','Return to page')} {saved}</button> : <p>{tx('جرّب تحط علامة وتنقل بين الصفحات.','Set a bookmark, then switch pages.')}</p>}</div>
  </>
}

function Home({ tx, items, lang }) {
  const [ids,setIds] = useState(()=>items.map(item=>item.slug))
  const shift = (i,dir) => {
    const next = [...ids]
    next.splice(i+dir,0,...next.splice(i,1))
    setIds(next)
  }
  return <ol className="rt-order" aria-live="polite">{ids.map((id,i)=>{
    const name=items.find(item=>item.slug===id)[lang][0]
    return <li key={id}><span>{name}</span>
      <button disabled={!i} type="button" onClick={()=>shift(i,-1)} aria-label={tx('قدّم ','Move up ')+name}><ArrowUp size={16} aria-hidden="true" /></button>
      <button disabled={i===ids.length-1} type="button" onClick={()=>shift(i,1)} aria-label={tx('أخّر ','Move down ')+name}><ArrowDown size={16} aria-hidden="true" /></button>
    </li>
  })}</ol>
}

export function TourPreview({ tx, lang, initial, active }) {
  const [chosen,setChosen] = useState(initial?.slug)
  const items = tours.filter(tour => active.includes(tour.section))
  // A single transit tile appears on Home although there are two tours.
  const home = items.filter((item,i)=>items.findIndex(row=>row.section===item.section)===i)
  const demos = home.length>1 ? [...items,{slug:'home',ar:['رتّب الرئيسية'],en:['Arrange Home']}] : items
  const current = demos.find(demo=>demo.slug===chosen) || demos[0]
  const host = useRef(null)
  const [touched,setTouched] = useState(false)
  useEffect(()=>{
    const root = host.current
    if (!root || touched || initial || typeof IntersectionObserver==='undefined' || !window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches) return
    // A single change as the visitor reaches the preview. Never interrupt a
    // selected demo or move content continuously underneath the pointer.
    const io = new IntersectionObserver(entries=>{
      if (entries.some(entry=>entry.isIntersecting && entry.boundingClientRect.top < 0)) {
        setChosen(items[1]?.slug)
        io.disconnect()
      }
    }, { threshold:[.4,.7,1] })
    io.observe(root)
    return ()=>io.disconnect()
  },[touched,initial,active.join(',')])
  if (!current) return null
  const slug = current.slug
  const Icon = icons[slug]
  return <aside ref={host} className="rt-demo" onFocusCapture={()=>setTouched(true)} onPointerDown={()=>setTouched(true)} aria-label={tx('جرّب رفيق','Try Rafeeq')}>
    <div className="rt-device">
      <div className="rt-cap"><img src="/icon.svg" alt="" width="26" height="26" />{tx('معاينة تفاعلية','Interactive preview')}</div>
      <div className="rt-choices" role="group" aria-label={tx('اختار مثال','Choose a sample')}>
        {demos.map(item=>{
          const Glyph=icons[item.slug]
          return <button key={item.slug} type="button" aria-label={item[lang][0]} title={item[lang][0]} aria-pressed={item.slug===slug} onClick={()=>setChosen(item.slug)}><Glyph size={20} aria-hidden="true" /></button>
        })}
      </div>
      <div className="rt-screen" key={slug}>
        <h2 aria-live="polite"><Icon aria-hidden="true" size={20}/>{current[lang][0]}</h2>
        {slug==='paperwork' && <Paperwork tx={tx}/>}
        {(slug==='metro'||slug==='trains') && <Journey tx={tx} metro={slug==='metro'}/>}
        {slug==='expenses' && <Expenses tx={tx}/>}
        {slug==='products' && <Products tx={tx}/>}
        {slug==='prayer' && <BookmarkDemo tx={tx}/>}
        {slug==='home' && <Home tx={tx} lang={lang} key={home.map(row=>row.slug).join()} items={home}/>}
      </div>
      <div className="rt-note">{tx('بيانات للتجربة بس. مش بتتحفظ.','Sample data only. Nothing is saved.')}</div>
    </div>
  </aside>
}

export function TourLinks({ tx, lang, active }) {
  const items = tours.filter(t=>active.includes(t.section))
  if (!items.length) return null
  return <nav className="rt-links" aria-label={tx('صفحات المزايا','Feature pages')}>
    {items.map(t=><a key={t.slug} href={tourPath(t,lang)}>{t[lang][0]}</a>)}
  </nav>
}

export function InstallContext({ tx, lang }) {
  const [device,setDevice] = useState(null)
  useEffect(()=>setDevice(deviceKind(navigator.userAgent,navigator.maxTouchPoints)),[])
  return <div className="rt-install">
    {device==='desktop' && <figure><img width="140" height="140" src="/rafeeq-play-qr.svg" loading="lazy" alt={tx('رمز تحميل رفيق من جوجل بلاي','QR code for Rafeeq on Google Play')}/><figcaption>{tx('امسح بكاميرا موبايلك عشان تفتح جوجل بلاي','Scan with your phone to open Google Play')}</figcaption></figure>}
    {device==='ios' && <p>{tx('رفيق متاح لأندرويد بس حاليًا. تقدر تجرّب الأمثلة من المتصفح.','Rafeeq is currently Android only. You can try the examples in this browser.')}</p>}
    <div>
      <details>
        <summary>{tx('ليه رفيق بيطلب صلاحيات؟','Why does Rafeeq ask for permissions?')}</summary>
        <p>{tx('الكاميرا لمسح الباركود، والموقع لتحديد مكانك في الخدمات اللي محتاجاه، والإشعارات للتذكيرات. تقدر تغيّر اختياراتك من إعدادات الموبايل.', 'The app uses the camera to scan barcodes, location for features that need your position, and notifications for reminders. Change permissions in your phone settings.')}</p>
        <a href={lang==='en'?'/en/privacy':'/privacy'}>{tx('اقرأ سياسة الخصوصية','Read the privacy policy')}</a>
      </details>
      <details>
        <summary>{tx('إيه الجديد في رفيق؟','What’s new in Rafeeq?')}</summary>
        <p>{tx('تحسينات في الأداء والواجهة وتحديث بيانات الأدلة.', 'Performance and interface improvements, and updated guide data.')}</p>
        <a href={lang==='en'?'/en/help/':'/help/'}>{tx('محتاج مساعدة؟','Need help?')}</a>
      </details>
    </div>
  </div>
}
