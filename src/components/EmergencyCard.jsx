import { ShieldPlus } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { MEDICAL_DURATIONS, MEDICAL_FIELDS, buildMedicalQr, formatExpiry, hasMedicalData, isMedicalQrExpired, normalizeMedicalCard } from '../utils/medicalCard'

function QrSvg({ text }) {
  const [svg, setSvg] = useState('')
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let live = true
    setSvg(''); setFailed(false)
    import('@zxing/browser').then(async ({ BrowserQRCodeSvgWriter }) => {
      const { EncodeHintType, QRCodeDecoderErrorCorrectionLevel } = await import('@zxing/library')
      const hints = new Map([[EncodeHintType.ERROR_CORRECTION, QRCodeDecoderErrorCorrectionLevel.M]])
      const node = new BrowserQRCodeSvgWriter().write(text, 240, 240, hints)
      if (live) setSvg(new XMLSerializer().serializeToString(node))
    }).catch(() => { if (live) setFailed(true) })
    return () => { live = false }
  }, [text])
  if (failed) return <p role="alert" className="text-xs font-bold text-red-700">تعذر رسم الرمز. جرّب تقصّر البيانات.</p>
  return <div className="mx-auto h-60 w-60 rounded-xl bg-white p-2" role="img" aria-label="رمز QR لبطاقة الطوارئ" dangerouslySetInnerHTML={{ __html: svg }}/>
}

export default function EmergencyCard({ member, onSave, readOnly = false }) {
  const saved = useMemo(() => normalizeMedicalCard(member?.medicalCard), [member?.medicalCard])
  const [card, setCard] = useState(saved)
  const [hours, setHours] = useState(1)
  const [shared, setShared] = useState(null)
  const [now, setNow] = useState(Date.now())
  useEffect(() => { setCard(saved); setShared(null) }, [member?.id])
  useEffect(() => {
    if (!shared) return undefined
    const id = setInterval(() => setNow(Date.now()), 15000)
    return () => clearInterval(id)
  }, [shared])
  const expired = shared ? isMedicalQrExpired(shared.expiresAt, now) : false
  const set = (key, value) => setCard(current => ({ ...current, [key]: value }))
  const save = () => { onSave(normalizeMedicalCard(card)); setShared(null) }
  const show = () => {
    const clean = normalizeMedicalCard(card)
    onSave(clean)
    setShared(buildMedicalQr(member?.name, clean, hours))
    setNow(Date.now())
  }
  const input = 'w-full rounded-xl border border-line bg-white p-2.5 text-sm dark:border-night-line dark:bg-night-2'
  return <div className="space-y-3">
    <div className="rounded-2xl bg-gradient-to-br from-rose-600 to-red-700 p-4 text-white shadow-sm">
      <div className="flex items-center gap-2 text-sm font-extrabold"><ShieldPlus size={18} aria-hidden="true"/> بطاقة طوارئ {member?.name}</div>
      <p className="mt-1 text-xs leading-5 text-white/90">بيانات الطوارئ بتتحفظ على موبايلك بس ومش بتتبعت لأي سيرفر. الرمز بيطلع نص عادي يقرأه أي كاميرا، فاعرضه لحد تثق فيه وقت الحاجة.</p>
    </div>
    <div className="flex flex-wrap gap-2">
      <a href="tel:123" className="rounded-xl bg-rose-600 px-3 py-2 text-xs font-bold text-white" dir="ltr">إسعاف 123</a>
      <a href="tel:0223647545" className="rounded-xl border border-rose-300 px-3 py-2 text-xs font-bold text-rose-700 dark:border-rose-500/40 dark:text-rose-300" dir="ltr">مركز السموم 0223647545</a>
    </div>
    <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">الأرقام دي بتشتغل من غير ما تملأ أي حاجة، والذي تكتبه تحت بيتضاف للرمز لما تحفظه.</p>
    <fieldset disabled={readOnly} className="grid gap-2.5 rounded-2xl border border-line bg-white p-3 sm:grid-cols-2 dark:border-night-line dark:bg-night-2">
      {MEDICAL_FIELDS.map(([key, label, max]) => <label key={key} className="grid gap-1 text-xs font-bold">{label}
        <input value={card[key] || ''} maxLength={max} onChange={event => set(key, event.target.value)} inputMode={key === 'contactPhone' ? 'tel' : 'text'} className={input}/>
      </label>)}
    </fieldset>
    <div className="flex flex-wrap items-end gap-2">
      <label className="grid gap-1 text-xs font-bold">مدة ظهور الرمز
        <select value={hours} onChange={event => setHours(Number(event.target.value))} className={input}>{MEDICAL_DURATIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      </label>
      <button type="button" onClick={save} disabled={readOnly} className="rounded-xl border border-brand px-4 py-2 text-xs font-bold text-brand disabled:opacity-50">حفظ البيانات</button>
      <button type="button" onClick={show} disabled={!hasMedicalData(card)} className="rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white disabled:opacity-50">اعرض رمز QR</button>
    </div>
    {shared && !expired && <div className="space-y-2 rounded-2xl border border-line bg-white p-4 text-center shadow-sm dark:border-night-line dark:bg-night-2">
      <QrSvg text={shared.text}/>
      <p className="text-xs font-bold">يظهر لحد {formatExpiry(shared.expiresAt)}</p>
      <p className="text-xs leading-5 text-slate-500">الوقت ده علامة مكتوبة جوه الرمز وبيختفي من الشاشة بعده. لو حد صوّره، الصورة تفضل تتقرأ.</p>
      <button type="button" onClick={() => setShared(null)} className="rounded-xl bg-paper px-3 py-1 text-xs font-bold dark:bg-night">إخفاء الآن</button>
    </div>}
    {shared && expired && <p role="status" className="rounded-xl bg-paper p-3 text-xs font-bold dark:bg-night">انتهت مدة الرمز واتخفى. اعرضه تاني لو محتاج.</p>}
  </div>
}
