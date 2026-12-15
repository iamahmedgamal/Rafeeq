// صفحة معاينة محلية: بتركّب مكوّن Places الحقيقي بنفس الستايل والداتا، عشان مراجعة شكل درجة الدقة.
import {createRoot} from 'react-dom/client'
import './index.css'
import Places from './components/Places'
const root=createRoot(document.getElementById('root'))
root.render(<div className="mx-auto max-w-md p-3" dir="rtl"><Places id="id-card" lang="ar"/></div>)
