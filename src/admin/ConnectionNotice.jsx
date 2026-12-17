import { useEffect, useState } from 'react'
import { adminText } from './adminI18n.js'

export default function ConnectionNotice({ lang = 'ar' } = {}) {
  const at = ar => adminText(lang, ar)
  const [offline, setOffline] = useState(() => navigator.onLine === false)
  const [reconnected, setReconnected] = useState(false)
  useEffect(() => {
    function lost() { setOffline(true); setReconnected(false) }
    function back() { setOffline(false); setReconnected(true) }
    window.addEventListener('offline', lost)
    window.addEventListener('online', back)
    return () => {
      window.removeEventListener('offline', lost)
      window.removeEventListener('online', back)
    }
  }, [])
  if (!offline && !reconnected) return null
  return <div role="status" className="flex items-center justify-between gap-3 rounded-xl border border-amber-400 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-950 dark:bg-night-2 dark:text-amber-100">
    <span>{at(offline ? 'الاتصال مقطوع. البيانات المعروضة ممكن تكون قديمة. استنى رجوع النت قبل الحفظ أو مراجعة المدفوعات.' : 'الاتصال رجع. حدّث القسم اللي شغال عليه وراجع آخر عملية قبل ما تكررها.')}</span>
    {!offline && <button type="button" className="min-h-11 px-3 underline" onClick={()=>setReconnected(false)}>{at('إغلاق')}</button>}
  </div>
}
