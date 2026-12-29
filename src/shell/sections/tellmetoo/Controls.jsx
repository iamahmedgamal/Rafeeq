import { useCallback, useEffect, useState } from 'react'
import { explain } from './api'
import { useAction } from './hooks'
import { Confirm, Problem } from './parts'
import { lines } from './words'

function Switch({ on, title, off, warn, closeLabel, openLabel, readOnly, save }) {
  const { busy, error, run } = useAction()
  return (
    <section>
      <h3>{title}: {on ? 'مفتوح' : 'مقفول'}</h3>
      {!on && <p>{off}</p>}
      {on
        ? <Confirm danger label={closeLabel} warn={warn} disabled={busy || readOnly} onYes={() => run(() => save(false))} />
        : <button type="button" className="tmt-solid" disabled={busy || readOnly} onClick={() => run(() => save(true))}>{openLabel}</button>}
      <Problem>{error}</Problem>
    </section>
  )
}

function Notice({ notice, readOnly, save }) {
  const [form, setForm] = useState({ ar: notice?.ar || '', en: notice?.en || '' })
  const { busy, error, run } = useAction()
  const same = form.ar === (notice?.ar || '') && form.en === (notice?.en || '')
  const half = Boolean(form.ar.trim()) !== Boolean(form.en.trim())
  return (
    <section>
      <h3>إعلان لكل الناس</h3>
      <p>بيظهر فوق في الموقع والتطبيق لحد ما تشيله.</p>
      <form className="tmt-form" onSubmit={event => { event.preventDefault(); run(() => save(form.ar.trim() ? { ar: form.ar.trim(), en: form.en.trim() } : null)) }}>
        <label className="tmt-wide">بالعربي<input dir="rtl" maxLength={200} value={form.ar} onChange={event => setForm({ ...form, ar: event.target.value })} /></label>
        <label className="tmt-wide">بالإنجليزي<input dir="ltr" maxLength={200} value={form.en} onChange={event => setForm({ ...form, en: event.target.value })} /></label>
        {half && <p className="tmt-wide">اكتبه باللغتين، عشان كل واحد يشوفه بلغته.</p>}
        <button className="tmt-solid" disabled={busy || readOnly || same || half}>{form.ar.trim() || !notice ? 'انشر الإعلان' : 'شيل الإعلان'}</button>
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
      <form className="tmt-form" onSubmit={event => { event.preventDefault(); run(() => save(next)) }}>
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
  if (!settings) return failed ? <Problem retry={load}>{failed}</Problem> : <p className="tmt-quiet">ثانية…</p>

  const save = key => async value => { setSettings(await desk.saveSettings({ [key]: value })) }
  return (
    <div className="tmt-controls">
      <Switch on={settings.sending} title="إرسال الرسايل" off="محدش يقدر يبعت لأي صفحة دلوقتي." warn="كل الصفحات هتبطل تستقبل رسايل لحد ما تفتحه تاني." closeLabel="اقفل الإرسال" openLabel="افتح الإرسال" readOnly={readOnly} save={save('sending')} />
      <Switch on={settings.signups} title="الحسابات الجديدة" off="محدش يقدر يعمل حساب جديد دلوقتي." warn="اللي عنده حساب هيفضل شغال عادي، بس محدش جديد هيعرف يسجّل." closeLabel="اقفل التسجيل" openLabel="افتح التسجيل" readOnly={readOnly} save={save('signups')} />
      <Notice key={JSON.stringify(settings.notice)} notice={settings.notice} readOnly={readOnly} save={save('notice')} />
      <Words key={`b${settings.blockWords.join('|')}`} title="كلمات بتمنع الرسالة" about="الرسالة اللي فيها كلمة من دول مش بتتبعت أصلًا. دي زيادة على القايمة الموجودة في السيرفر." words={settings.blockWords} readOnly={readOnly} save={save('blockWords')} />
      <Words key={`f${settings.filterWords.join('|')}`} title="كلمات بتودّي للمتفلتر" about="الرسالة بتوصل، بس في المتفلتر بدل الرسايل العادية." words={settings.filterWords} readOnly={readOnly} save={save('filterWords')} />
    </div>
  )
}
