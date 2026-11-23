import { sourceMessage } from './sourceStatus'
import { fmtNum } from './ui'

// Shows the open-payment-requests count. A count from the fallback read is exact only when the read
// did not reach its limit; otherwise it is a lower bound and is written as "at least N", also for 0.
export default function AgedPaymentsStatus({ state, value }) {
  const fallback = Boolean(value && typeof value === 'object' && value.scanned !== undefined)
  const text = sourceMessage(state) || (fallback ? (value.partial ? 'على الأقل ' : '') + fmtNum(value.count) : fmtNum(value))
  return (
    <p className="text-sm">
      طلبات دفع لسه مفتوحة بعد يومين · <strong>{text}</strong>
      {fallback && value.partial && (
        <span className="block text-xs opacity-70">
          الاستعلام المركّب فشل (غالباً الفهرس مش مفعّل على Firebase، من غير تأكيد). العدد من أحدث {fmtNum(value.scanned)} طلب قديم بس، وممكن يكون أقل من الحقيقي. تفعيل ملف الفهارس بيرجّع العدد الكامل.
        </span>
      )}
    </p>
  )
}
