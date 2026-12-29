import { useCallback, useEffect, useState } from 'react'
import { explain } from './api'
import { useAction } from './hooks'
import { Confirm, Loading, Problem } from './parts'
import { lines } from './words'

function Switch({ on, title, off, warn, closeLabel, openLabel, readOnly, save }) {
  const { busy, error, run } = useAction()
  return (
    <section>
      <h3>{title}: {on ? 'مفتوح' : 'مقفول'}</h3>
      {!on && <p>{off}</p>}
      {on
        ? <Confirm danger quiet label={closeLabel} warn={warn} disabled={busy || readOnly} onYes={() => run(() => save(false), `${title}: اتقفل`)} />
        : <button type="button" className="tmt-solid" disabled={busy || readOnly} onClick={() => run(() => save(true), `${title}: اتفتح`)}>{openLabel}</button>}
      <Problem>{error}</Problem>
    </section>
  )
}

// Anything the app shows to everyone is written twice, because each person sees it in their own language.
function Both({ title, about, now: notice, max, put, take, readOnly, save }) {
  const [form, setForm] = useState({ ar: notice?.ar || '', en: notice?.en || '' })
  const { busy, error, run } = useAction()
  const same = form.ar === (notice?.ar || '') && form.en === (notice?.en || '')
  const half = Boolean(form.ar.trim()) !== Boolean(form.en.trim())
  return (
    <section>
      <h3>{title}</h3>
      <p>{about}</p>
      <form className="tmt-form" onSubmit={event => { event.preventDefault(); run(() => save({ ar: form.ar.trim(), en: form.en.trim() }), 'اتنشر') }}>
        <label className="tmt-wide">بالعربي<input dir="rtl" maxLength={max} value={form.ar} onChange={event => setForm({ ...form, ar: event.target.value })} /></label>
        <label className="tmt-wide">بالإنجليزي<input dir="ltr" maxLength={max} value={form.en} onChange={event => setForm({ ...form, en: event.target.value })} /></label>
        {half && <p className="tmt-wide">اكتبه باللغتين، عشان كل واحد يشوفه بلغته.</p>}
        <div className="tmt-actions tmt-wide">
          <button className="tmt-solid" disabled={busy || readOnly || same || half || !form.ar.trim()}>{put}</button>
          {notice && <button type="button" className="tmt-line" disabled={busy || readOnly} onClick={() => run(() => save(null), 'اتشال')}>{take}</button>}
        </div>
        <Problem>{error}</Problem>
      </form>
    </section>
  )
}

function Words({ title, about, words, readOnly, save }) {
  const [text, setText] = useState(words.join('\n'))
  const { busy, error, run } = useAction()
  const next = lines(text)
  const same = next.join('\n') === words.join('\n')
  return (
    <section>
      <h3>{title}</h3>
      <p>{about}</p>
      <form className="tmt-form" onSubmit={event => { event.preventDefault(); run(() => save(next), 'الكلمات اتحفظت') }}>
        <label className="tmt-wide">كل كلمة أو جملة في سطر<textarea dir="auto" rows={5} value={text} onChange={event => setText(event.target.value)} /></label>
        <button className="tmt-solid" disabled={busy || readOnly || same}>احفظ الكلمات</button>
        <Problem>{error}</Problem>
      </form>
    </section>
  )
}

export default function Controls({ desk, readOnly }) {
  const [settings, setSettings] = useState(null)
  const [failed, setFailed] = useState('')
  const load = useCallback(() => {
    let live = true
    setFailed('')
    desk.settings().then(data => live && setSettings(data), problem => live && setFailed(explain(problem)))
    return () => { live = false }
  }, [desk])
  useEffect(() => load(), [load])
  if (!settings) return failed ? <Problem retry={load}>{failed}</Problem> : <Loading />

  const save = key => async value => { setSettings(await desk.saveSettings({ [key]: value })) }
  return (
    <div className="tmt-controls">
      <Switch on={settings.sending} title="إرسال الرسايل" off="محدش يقدر يبعت لأي صفحة دلوقتي." warn="كل الصفحات هتبطل تستقبل رسايل لحد ما تفتحه تاني." closeLabel="اقفل الإرسال" openLabel="افتح الإرسال" readOnly={readOnly} save={save('sending')} />
      <Switch on={settings.signups} title="الحسابات الجديدة" off="محدش يقدر يعمل حساب جديد دلوقتي." warn="اللي عنده حساب هيفضل شغال عادي، بس محدش جديد هيعرف يسجّل." closeLabel="اقفل التسجيل" openLabel="افتح التسجيل" readOnly={readOnly} save={save('signups')} />
      <Switch on={settings.pictures} title="رفع الصور" off="محدش يقدر يرفع صورة بروفايل أو يرد بصورة دلوقتي. الصور القديمة لسه ظاهرة." warn="محدش هيقدر يرفع صورة جديدة. الصور اللي موجودة هتفضل ظاهرة." closeLabel="اقفل الصور" openLabel="افتح الصور" readOnly={readOnly} save={save('pictures')} />
      <Both key={`n${JSON.stringify(settings.notice)}`} title="إعلان لكل الناس" about="بيظهر فوق في الموقع والتطبيق لحد ما تشيله." max={200} put="انشر الإعلان" take="شيل الإعلان" now={settings.notice} readOnly={readOnly} save={save('notice')} />
      <Both key={`q${JSON.stringify(settings.question)}`} title="سؤال اليوم" about="التطبيق بيقترح سؤال جديد كل يوم لوحده. لو كتبت سؤال هنا، هيظهر مكانه لحد ما تشيله." max={100} put="انشر السؤال" take="رجّع الأسئلة اليومية" now={settings.question} readOnly={readOnly} save={save('question')} />
      <Words key={`b${settings.blockWords.join('|')}`} title="كلمات بتمنع الرسالة" about="الرسالة اللي فيها كلمة من دول مش بتتبعت أصلًا. دي زيادة على القايمة الموجودة في السيرفر." words={settings.blockWords} readOnly={readOnly} save={save('blockWords')} />
      <Words key={`f${settings.filterWords.join('|')}`} title="كلمات بتودّي للمتفلتر" about="الرسالة بتوصل، بس في المتفلتر بدل الرسايل العادية." words={settings.filterWords} readOnly={readOnly} save={save('filterWords')} />
    </div>
  )
}
