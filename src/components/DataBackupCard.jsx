import { englishUiText } from '../utils/englishUiText.js'
import { useRef, useState } from 'react'
import { createDataBackup, restoreDataBackup } from '../utils/dataBackup'
import { askConfirm } from '../utils/askConfirm'

// Pro: encrypted backup file for Expenses data. Everything stays on the device.
export default function DataBackupCard({ lang = 'ar' }) {
  const en = lang === 'en'
  const [pass, setPass] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const fileRef = useRef(null)
  const fail = e => setMsg(
    e?.message === 'restore_incomplete' ? (en ? 'Partial restore. Keep your backup and check expenses.' : 'الاسترجاع مكملش. احتفظ بالملف وراجع بيانات المصروفات.') :
    e?.message === 'restore_failed' ? (en ? 'Could not save. Check free space and try again.' : 'الحفظ فشل. اتأكد من المساحة المتاحة وجرب تاني.') :
    e?.message === 'wrong_password' ? (en ? 'Wrong password.' : 'كلمة السر غلط.') : e?.message === 'short_password' ? (en ? 'The password must be at least 6 letters or digits.' : 'كلمة السر لازم تكون 6 حروف أو أرقام على الأقل.') : e?.message === 'bad_file' ? (en ? 'This file is not a Rafeeq backup.' : 'الملف ده مش نسخة احتياطية من رفيق.') : (en ? 'Something went wrong. Try again.' : 'حصلت مشكلة. جرب تاني.'))
  const save = async () => {
    setBusy(true); setMsg('')
    try {
      const text = await createDataBackup(pass)
      // The day in the name is the person's day: a backup taken at 01:00 Cairo was dated the UTC day before (23 Dec 2026).
      const file = new File([text], 'rafeeq-backup-' + new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' }) + '.json', { type: 'application/json' })
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: en ? 'Rafeeq backup' : 'نسخة رفيق الاحتياطية' })
      else { const url = URL.createObjectURL(file); const a = document.createElement('a'); a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000) }
      setMsg(en ? 'The backup is ready. Keep the password: without it there is no restore.' : 'النسخة جاهزة. احتفظ بكلمة السر، من غيرها مفيش استرجاع.')
    } catch (e) { if (e?.name !== 'AbortError') fail(e) } finally { setBusy(false) }
  }
  const restore = async e => {
    const f = e.target.files?.[0]; e.target.value = ''
    if (!f) return
    // The app has one confirmation dialog: window.confirm reads «localhost says» on Android and is not translated.
    const go = await askConfirm({ message: en ? 'Restoring will replace the expenses data on this device. Continue?' : 'الاسترجاع هيستبدل بيانات المصروفات الحالية على الجهاز ده. تكمل؟', confirmText: en ? 'Restore' : 'استرجع', cancelText: en ? 'Cancel' : 'إلغاء', danger: true })
    if (!go) return
    setBusy(true); setMsg('')
    try {
      const n = await restoreDataBackup(await f.text(), pass)
      setMsg(n ? (en ? 'Restored. The app will reload.' : 'تم الاسترجاع. هنعيد تحميل التطبيق.') : (en ? 'The file has no data.' : 'الملف مفيهوش بيانات.'))
      if (n) setTimeout(() => window.location.reload(), 900)
    } catch (er) { fail(er) } finally { setBusy(false) }
  }
  return (
    <section className="space-y-2 rounded-2xl bg-white p-3 shadow-sm dark:bg-night-2">
      <h3 className="text-[13px] font-extrabold text-ink dark:text-softgray">{en ? 'Expenses backup' : 'نسخة احتياطية للمصروفات (Pro)'}</h3>
      <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">{en ? 'A file encrypted with a password you choose, saved on your phone only. You can move it to a new phone.' : 'ملف مشفر بكلمة سر من اختيارك، بيتحفظ على موبايلك بس. تقدر تنقله لموبايل جديد.'}</p>
      <input type="password" aria-label={en ? "Backup password" : "كلمة سر النسخة"} autoComplete="off" value={pass} onChange={e => setPass(e.target.value)} placeholder={en ? 'Backup password' : 'كلمة سر النسخة'} className="w-full rounded-xl border border-line bg-paper px-3 py-2 text-[13px] dark:border-night dark:bg-night" />
      <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">{en ? 'At least 6 letters or digits.' : '6 حروف أو أرقام على الأقل.'}</p>
      <div className="flex gap-2">
        <button type="button" disabled={busy || !pass} onClick={save} className="rf-tap min-h-[44px] flex-1 rounded-xl bg-brand text-[12px] font-bold text-white disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-night-line dark:disabled:text-slate-400">{englishUiText("احفظ نسخة", lang)}</button>
        <button type="button" disabled={busy || !pass} onClick={() => fileRef.current?.click()} className="rf-tap min-h-[44px] flex-1 rounded-xl bg-paper text-[12px] font-bold text-brand disabled:opacity-50 dark:bg-night">{englishUiText("استرجع من ملف", lang)}</button>
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={restore} />
      </div>
      {msg && <p role="status" className="text-xs font-bold text-brand">{msg}</p>}
    </section>
  )
}
