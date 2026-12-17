import { sourceMessage } from './sourceStatus'
import { fmtNum } from './ui'
import { adminDir, adminText } from './adminI18n'

// Shows the open-payment-requests count. A count from the fallback read is exact only when the read
// did not reach its limit; otherwise it is a lower bound and is written as "at least N", also for 0.
export default function AgedPaymentsStatus({ state, value, unannounced, lang = 'ar' }) {
  const at = (ar, vars) => adminText(lang, ar, vars)
  const fallback = Boolean(value && typeof value === 'object' && value.scanned !== undefined)
  const text = (sourceMessage(state) ? at(sourceMessage(state)) : '') || (fallback ? (value.partial ? at('على الأقل ') : '') + fmtNum(value.count, lang) : fmtNum(value, lang))
  return (
    <p className="text-sm" dir={adminDir(lang)}>
      {at('طلبات دفع لسه مفتوحة بعد يومين')} · <strong>{text}</strong>
      {unannounced && unannounced.state === 'ready' && Number(unannounced.value) > 0 && (
        <span role="alert" className="mt-1 block text-xs font-bold text-amber-800 dark:text-amber-200">
          {at('ومنهم {n} طلب مالهمش إشعار مسجّل للمالك — الإشعار ممكن يكون فشل من غير ما حد ياخد باله.',{n:fmtNum(unannounced.value,lang)})}
        </span>
      )}
      {unannounced && unannounced.state !== 'ready' && (
        <span className="mt-1 block text-xs opacity-70">{at('عدد الطلبات اللي من غير إشعار ما اتقراش: {state}',{state:at(sourceMessage(unannounced.state))})}</span>
      )}
      {fallback && value.partial && (
        <span className="block text-xs opacity-70">
          {at('الاستعلام المركّب فشل (غالباً الفهرس مش مفعّل على Firebase، من غير تأكيد). العدد من أحدث {n} طلب قديم بس، وممكن يكون أقل من الحقيقي. تفعيل ملف الفهارس بيرجّع العدد الكامل.',{n:fmtNum(value.scanned,lang)})}
        </span>
      )}
    </p>
  )
}
