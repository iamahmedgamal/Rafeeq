import { useCallback, useState } from 'react'
import { useAction, useFetched } from './hooks'
import { Loading, Panel, Problem } from './parts'
import { THEMES, count, lines } from './words'

// A feature is flipped at once. Closing sending or sign-ups stops the whole app for people, so that asks first.
function Switch({ on, title, about, warn, readOnly, save }) {
  const [asking, setAsking] = useState(false)
  const { busy, error, run } = useAction()
  const flip = async () => { await run(() => save(!on), `${title}: ${on ? 'اتقفل' : 'اتفتح'}`); setAsking(false) }
  return (
    <div className="tmt-switch">
      <label>
        <span><b>{title}</b><small>{about}</small></span>
        <input type="checkbox" role="switch" checked={on} disabled={busy || readOnly} onChange={() => (on && warn ? setAsking(true) : flip())} />
      </label>
      {asking && <div className="tmt-confirm"><p>{warn}</p><button type="button" className="tmt-ban" disabled={busy} onClick={flip}>أيوه، اقفله</button><button type="button" className="tmt-plain" disabled={busy} onClick={() => setAsking(false)}>لأ، ارجع</button></div>}
      <Problem>{error}</Problem>
    </div>
  )
}

function Amount({ title, about, value, low, high, readOnly, save }) {
  const [typed, setTyped] = useState(String(value))
  const { busy, error, run } = useAction()
  const next = Number(typed)
  const wrong = !Number.isInteger(next) || typed.trim() === '' || next < low || next > high
  return (
    <form className="tmt-amount" onSubmit={event => { event.preventDefault(); run(() => save(next), 'اتحفظ') }}>
      <label><span><b>{title}</b><small>{about}</small></span><input type="number" inputMode="numeric" min={low} max={high} value={typed} disabled={readOnly} onChange={event => setTyped(event.target.value)} /></label>
      {next !== value && <button className="tmt-solid" disabled={busy || readOnly || wrong}>احفظ</button>}
      {wrong && <p className="tmt-soft">من {count(low)} لـ{count(high)}.</p>}
      <Problem>{error}</Problem>
    </form>
  )
}

function Colours({ themes, readOnly, save }) {
  const { busy, error, run } = useAction()
  const flip = id => run(() => save(themes.includes(id) ? themes.filter(other => other !== id) : [...themes, id]), 'الألوان اتغيّرت')
  return (
    <>
      <div className="tmt-swatches" role="group" aria-label="ألوان الصفحات">
        {Object.entries(THEMES).map(([id, [label, colour]]) => (
          <label key={id} style={{ '--c': colour }}><input type="checkbox" checked={themes.includes(id)} disabled={busy || readOnly || (themes.length === 1 && themes[0] === id)} onChange={() => flip(id)} />{label}</label>
        ))}
      </div>
      <Problem>{error}</Problem>
    </>
  )
}

// Anything the app shows to everyone is written twice, because each person sees it in their own language.
function Both({ title, about, preview: Preview, now: notice, max, put, take, readOnly, save }) {
  const [form, setForm] = useState({ ar: notice?.ar || '', en: notice?.en || '' })
  const { busy, error, run } = useAction()
  const same = form.ar === (notice?.ar || '') && form.en === (notice?.en || '')
  const half = Boolean(form.ar.trim()) !== Boolean(form.en.trim())
  return (
    <Panel title={title}>
      <p className="tmt-soft">{about}</p>
      <form className="tmt-form" onSubmit={event => { event.preventDefault(); run(() => save({ ar: form.ar.trim(), en: form.en.trim() }), 'اتنشر') }}>
        <label className="tmt-wide">بالعربي<input dir="rtl" maxLength={max} value={form.ar} onChange={event => setForm({ ...form, ar: event.target.value })} /></label>
        <label className="tmt-wide">بالإنجليزي<input dir="ltr" maxLength={max} value={form.en} onChange={event => setForm({ ...form, en: event.target.value })} /></label>
        {Preview && <Preview text={form.ar.trim()} />}
        {half && <p className="tmt-wide">اكتبه باللغتين، عشان كل واحد يشوفه بلغته.</p>}
        <div className="tmt-actions tmt-wide">
          <button className="tmt-solid" disabled={busy || readOnly || same || half || !form.ar.trim()}>{put}</button>
          {notice && <button type="button" className="tmt-line" disabled={busy || readOnly} onClick={() => run(() => save(null), 'اتشال')}>{take}</button>}
        </div>
        <Problem>{error}</Problem>
      </form>
    </Panel>
  )
}

function Words({ title, about, words, readOnly, save }) {
  const [text, setText] = useState(words.join('\n'))
  const { busy, error, run } = useAction()
  const next = lines(text)
  const same = next.join('\n') === words.join('\n')
  return (
    <Panel title={title}>
      <p className="tmt-soft">{about}</p>
      <form className="tmt-form" onSubmit={event => { event.preventDefault(); run(() => save(next), 'الكلمات اتحفظت') }}>
        <label className="tmt-wide">كل كلمة أو جملة في سطر<textarea dir="auto" rows={5} value={text} onChange={event => setText(event.target.value)} /></label>
        <button className="tmt-solid" disabled={busy || readOnly || same}>احفظ الكلمات</button>
        <Problem>{error}</Problem>
      </form>
    </Panel>
  )
}

// How the line looks on the yellow first screen, so its length is judged before anyone sees it.
const Poster = ({ text }) => <p className="tmt-poster tmt-wide" aria-hidden="true">{text || 'خلّي الناس تقولك اللي مش هتقوله في وشك'}</p>

const FEATURES = [
  ['sending', 'إرسال الرسايل', 'الناس تقدر تبعت رسايل للصفحات.', 'كل الصفحات هتبطل تستقبل رسايل لحد ما تفتحه تاني.'],
  ['signups', 'الحسابات الجديدة', 'أي حد يقدر يعمل حساب.', 'محدش جديد هيعرف يسجّل. اللي عنده حساب هيفضل شغال عادي.'],
  ['pictures', 'رفع الصور', 'صورة البروفايل والرد بصورة. الصور القديمة بتفضل ظاهرة لو قفلته.'],
  ['explore', 'Explore', 'صفحة اكتشاف الردود والناس.'],
  ['likes', 'اللايكات', 'الإعجاب بالردود المنشورة.'],
  ['follows', 'المتابعة', 'متابعة ناس جديدة.'],
  ['daily', 'سؤال اليوم', 'اقتراح سؤال جديد كل يوم لصاحب الصفحة.'],
]

export default function Controls({ desk, readOnly }) {
  const { data: settings, failed, reload, set } = useFetched(useCallback(() => desk.settings(), [desk]))
  if (!settings) return failed ? <Problem retry={reload}>{failed}</Problem> : <Loading />

  const save = key => async value => { set(await desk.saveSettings({ [key]: value })) }
  const shared = key => ({ readOnly, save: save(key) })
  return (
    <>
      <p className="tmt-soft">أي تغيير هنا بيوصل للموقع والتطبيق في خلال دقيقة، من غير تحديث.</p>
      <div className="tmt-board tmt-controls">
        <Panel title="تشغيل وقفل">{FEATURES.map(([key, title, about, warn]) => <Switch key={key} title={title} about={about} warn={warn} on={settings[key]} {...shared(key)} />)}</Panel>
        <div className="tmt-stack">
          <Panel title="ألوان الصفحات"><p className="tmt-soft">الألوان اللي أصحاب الصفحات يقدروا يختاروا منها.</p><Colours themes={settings.themes} {...shared('themes')} /></Panel>
          <Panel title="حدود">
            <Amount key={`m${settings.maxMessage}`} title="أطول رسالة" about="عدد الحروف في الرسالة الواحدة." value={settings.maxMessage} low={50} high={500} {...shared('maxMessage')} />
            <Amount key={`d${settings.sendsPerDay}`} title="رسايل الجهاز في اليوم" about="بعدها الجهاز بيستنى لبكرة." value={settings.sendsPerDay} low={5} high={500} {...shared('sendsPerDay')} />
            <Amount key={`s${settings.autoStrikes}`} title="محاولات كلام ممنوع" about="لو جهاز وصل للعدد ده في يوم، بيقف يوم كامل." value={settings.autoStrikes} low={2} high={50} {...shared('autoStrikes')} />
            <Amount key={`r${settings.autoReporters}`} title="ناس بلّغت عن نفس الجهاز" about="لو وصلوا للعدد ده في شهر، بيقف أسبوع." value={settings.autoReporters} low={2} high={50} {...shared('autoReporters')} />
            <Amount key={`a${settings.minAndroid}`} title="أقل نسخة أندرويد" about="النسخ الأقدم بتطلب تحديث قبل ما تفتح. 0 يعني كله شغال." value={settings.minAndroid} low={0} high={1000000} {...shared('minAndroid')} />
          </Panel>
        </div>
        <Both key={`h${JSON.stringify(settings.headline)}`} title="الجملة الرئيسية" about="الكلام الكبير في أول شاشة في الموقع والتطبيق." preview={Poster} max={60} put="انشر الجملة" take="رجّع الأصلية" now={settings.headline} {...shared('headline')} />
        <div className="tmt-stack">
        <Both key={`n${JSON.stringify(settings.notice)}`} title="إعلان لكل الناس" about="بيظهر فوق في الموقع والتطبيق لحد ما تشيله." max={200} put="انشر الإعلان" take="شيل الإعلان" now={settings.notice} {...shared('notice')} />
        <Both key={`q${JSON.stringify(settings.question)}`} title="سؤال اليوم" about="التطبيق بيقترح سؤال جديد كل يوم لوحده. لو كتبت سؤال هنا، هيظهر مكانه لحد ما تشيله." max={100} put="انشر السؤال" take="رجّع الأسئلة اليومية" now={settings.question} {...shared('question')} />
        </div>
        <Words key={`b${settings.blockWords.join('|')}`} title="كلمات بتمنع الرسالة" about="الرسالة اللي فيها كلمة من دول مش بتتبعت أصلًا. دي زيادة على القايمة الموجودة في السيرفر." words={settings.blockWords} {...shared('blockWords')} />
        <Words key={`f${settings.filterWords.join('|')}`} title="كلمات بتودّي للمتفلتر" about="الرسالة بتوصل، بس في المتفلتر بدل الرسايل العادية." words={settings.filterWords} {...shared('filterWords')} />
      </div>
    </>
  )
}
