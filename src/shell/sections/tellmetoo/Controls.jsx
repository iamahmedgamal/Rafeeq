import { useCallback, useState } from 'react'
import { useAction, useFetched } from './hooks'
import { Confirm, Loading, Panel, Problem } from './parts'
import { NoticePlace, placeOf } from './Notices'
import { THEMES, cairoClock, cairoTime, count, lines, noticeLink, versionName } from './words'

// A feature is flipped at once. Closing sending or sign-ups stops the whole app for people, so that asks first.
export function Switch({ on, title, about, warn, readOnly, save }) {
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

export function Amount({ title, about, value, low, high, readOnly, save }) {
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

// The strip at the top of the app. It can open a place inside it, and go away by itself.
function Banner({ now: notice, readOnly, save }) {
  const [form, setForm] = useState({ ar: notice?.ar || '', en: notice?.en || '' })
  const [spot, setSpot] = useState(placeOf(notice?.link))
  const [until, setUntil] = useState(notice?.until ? cairoClock(notice.until) : '')
  const { busy, error, run } = useAction()
  const link = spot.place ? noticeLink(spot.place, spot.where) : null
  const end = until ? cairoTime(until) : null
  const next = { ar: form.ar.trim(), en: form.en.trim(), link, until: end }
  const same = notice && ['ar', 'en', 'link', 'until'].every(key => (notice[key] ?? null) === next[key])
  const over = Boolean(notice?.until && notice.until * 1000 <= Date.now())
  const late = end !== null && end * 1000 <= Date.now()
  return (
    <Panel title="إعلان لكل الناس">
      <p className="tmt-soft">شريط فوق في الموقع والتطبيق لحد ما تشيله أو ميعاده يخلص.{over && ' الإعلان ده ميعاده خلص ومش ظاهر دلوقتي.'}</p>
      <form className="tmt-form" onSubmit={event => { event.preventDefault(); run(() => save(next), 'الإعلان اتنشر') }}>
        <label className="tmt-wide">بالعربي<input dir="rtl" maxLength={200} value={form.ar} onChange={event => setForm({ ...form, ar: event.target.value })} /></label>
        <label className="tmt-wide">بالإنجليزي<input dir="ltr" maxLength={200} value={form.en} onChange={event => setForm({ ...form, en: event.target.value })} /></label>
        <NoticePlace none="مش بيفتح حاجة" value={spot} onChange={setSpot} link={link} />
        <label>يختفي امتى، بتوقيت القاهرة<input type="datetime-local" dir="ltr" value={until} onChange={event => setUntil(event.target.value)} /></label>
        {until ? late && <p className="tmt-wide tmt-red">الميعاد ده عدّى.</p> : <p className="tmt-wide tmt-soft">سيب الميعاد فاضي عشان يفضل لحد ما تشيله.</p>}
        <div className="tmt-actions tmt-wide">
          <button className="tmt-solid" disabled={busy || readOnly || same || late || link === undefined || !next.ar || !next.en}>انشر الإعلان</button>
          {notice && <button type="button" className="tmt-line" disabled={busy || readOnly} onClick={() => run(() => save(null), 'الإعلان اتشال')}>شيل الإعلان</button>}
        </div>
        <Problem>{error}</Problem>
      </form>
    </Panel>
  )
}

// Older versions stop at a screen that asks for the update. Only a version somebody already has can be asked for, or
// everyone would be locked out with nothing to update to.
function Update({ desk, settings, readOnly, save }) {
  const { data, failed, reload } = useFetched(useCallback(() => desk.versions(), [desk]))
  const [least, setLeast] = useState(settings.minAndroid)
  const [form, setForm] = useState({ ar: settings.updateText?.ar || '', en: settings.updateText?.en || '' })
  const { busy, error, run } = useAction()
  const items = data?.items || []
  const ar = form.ar.trim()
  const en = form.en.trim()
  const same = least === settings.minAndroid && ar === (settings.updateText?.ar || '') && en === (settings.updateText?.en || '')
  const half = Boolean(ar) !== Boolean(en)
  const stopped = items.filter(item => item.version < least).reduce((sum, item) => sum + item.people, 0)
  const put = () => run(() => save({ minAndroid: least, updateText: ar ? { ar, en } : null }), 'اتحفظ')
  return (
    <Panel title="تحديث إجباري لأندرويد">
      <p className="tmt-soft">النسخ الأقدم من اللي تختارها هتقف على شاشة بتطلب التحديث.</p>
      <Problem retry={reload}>{failed}</Problem>
      <form className="tmt-form" onSubmit={event => event.preventDefault()}>
        <label className="tmt-wide">أقل نسخة تشتغل<select value={least} disabled={!data} onChange={event => setLeast(Number(event.target.value))}>
          <option value={0}>كل النسخ شغالة</option>
          {least > 0 && !items.some(item => item.version === least) && <option value={least}>{least}</option>}
          {items.map(item => <option key={item.version} value={item.version}>{versionName(item.version, items)} (عند {count(item.people)})</option>)}
        </select></label>
        {data && !items.length && <p className="tmt-wide tmt-soft">لسه محدش داخل من تطبيق أندرويد.</p>}
        <label className="tmt-wide">الرسالة بالعربي، لو عايز كلام غير الأصلي<input dir="rtl" maxLength={200} value={form.ar} onChange={event => setForm({ ...form, ar: event.target.value })} /></label>
        <label className="tmt-wide">وبالإنجليزي<input dir="ltr" maxLength={200} value={form.en} onChange={event => setForm({ ...form, en: event.target.value })} /></label>
        {half && <p className="tmt-wide">اكتبها باللغتين، عشان كل واحد يشوفها بلغته.</p>}
        <div className="tmt-actions tmt-wide"><Confirm key={`${least}${ar}${en}`} danger label="احفظ" warn={least ? `${count(stopped)} حساب هيقف لحد ما يحدّث. اتأكد إن النسخة الجديدة نزلت للناس.` : 'كل النسخ هتفضل شغالة.'} disabled={busy || readOnly || same || half} onYes={put} /></div>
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
  ['voice', 'الرد بالصوت', 'لمشتركين Plus.'],
  ['reactions', 'التفاعل بالإيموجي', 'ضحك وتصفيق وغيره على الردود المنشورة.'],
  ['polls', 'الاستطلاعات', 'سؤال باختيارات أو صور، والتصويت مجهول.'],
  ['support', 'رسايل الدعم', 'الناس تكتبلك من الإعدادات، وترد عليهم من صفحة الدعم.'],
  ['crashes', 'تقارير الأعطال', 'التطبيق يبعتلك لو وقع، من غير بيانات اليوزر.'],
  ['randomAsk', 'سؤال لحد عشوائي', 'زرار بيفتح صفحة حد من اللي ظاهرين في Explore عشان تسأله.'],
  ['storyTemplates', 'قوالب الستوري', 'أشكال جاهزة لصورة اللينك والردود.'],
  ['birthdays', 'عيد الميلاد', 'اللي يكتب يوم ميلاده بياخد تهنئة، ومحدش غيره بيشوفه.'],
  ['photoCheck', 'مراجعة الصور', 'برنامج ببلاش بيبص على الصور المنشورة، واللي يشك فيها بتستخبى لحد قرارك.'],
  ['holdFlagged', 'مراجعة الشتيمة', 'الرسايل اللي فيها شتيمة بتستنى قرارك يوم. لو قفلته بتروح للمتفلتر على طول.'],
]
const HABITS = [
  ['daily', 'الأسئلة اليومية', 'سؤال جديد كل يوم لكل واحد من بنك الأسئلة.'],
  ['streak', 'الستريك', 'عدد الأيام ورا بعض اللي رد فيها على سؤال.'],
  ['streakAds', 'رجوع الستريك بإعلان', 'سيبه مقفول لحد ما الإعلانات تتركّب في التطبيق.'],
  ['badges', 'الأوسمة', 'على الردود واللايكات والستريك والدعوات.'],
  ['visitors', 'عدد الزوار', 'صاحب Plus بيشوف كام حد فتح صفحته، من غير أسماء.'],
  ['invites', 'الدعوات', 'اللي يجيب صاحبه بياخد مكافأة أول ما صاحبه يرد على سؤال.'],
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
        <Panel title="تشغيل وقفل">{FEATURES.filter(([key]) => key in settings).map(([key, title, about, warn]) => <Switch key={key} title={title} about={about} warn={warn} on={settings[key]} {...shared(key)} />)}</Panel>
        <Panel title="الستريك والمكافآت">
          {HABITS.map(([key, title, about]) => <Switch key={key} title={title} about={about} on={settings[key]} {...shared(key)} />)}
          <Amount key={`x${settings.streakMaxDays}`} title="أيام ينفع ترجع" about="لو فوّت أكتر من كده، الستريك مش بيرجع غير من عندك." value={settings.streakMaxDays} low={0} high={7} {...shared('streakMaxDays')} />
          <Amount key={`z${settings.plusFreezes}`} title="أيام حماية مع Plus" about="في الشهر. بتتحسب لوحدها لما يفوّت يوم." value={settings.plusFreezes} low={0} high={10} {...shared('plusFreezes')} />
          <Amount key={`i${settings.inviteFreezes}`} title="مكافأة الدعوة: أيام حماية" about="لكل صاحب سجّل ورد على سؤال." value={settings.inviteFreezes} low={0} high={5} {...shared('inviteFreezes')} />
          <Amount key={`p${settings.invitePlusDays}`} title="مكافأة الدعوة: أيام Plus" about="0 يعني من غير Plus." value={settings.invitePlusDays} low={0} high={30} {...shared('invitePlusDays')} />
        </Panel>
        <div className="tmt-stack">
          <Panel title="ألوان الصفحات"><p className="tmt-soft">الألوان اللي أصحاب الصفحات يقدروا يختاروا منها.</p><Colours themes={settings.themes} {...shared('themes')} /></Panel>
          <Panel title="حدود">
            <Amount key={`m${settings.maxMessage}`} title="أطول رسالة" about="عدد الحروف في الرسالة الواحدة." value={settings.maxMessage} low={50} high={500} {...shared('maxMessage')} />
            <Amount key={`v${settings.voiceSeconds}`} title="أطول رد صوتي" about="بالثواني." value={settings.voiceSeconds} low={5} high={60} {...shared('voiceSeconds')} />
            {'handleMin' in settings && <><Amount key={`hm${settings.handleMin}`} title="أقصر لينك" about="للحسابات الجديدة. اللي عنده أقصر بيفضل شغال." value={settings.handleMin} low={3} high={10} {...shared('handleMin')} />
            <Amount key={`hx${settings.handleMax}`} title="أطول لينك" about="للحسابات الجديدة." value={settings.handleMax} low={12} high={24} {...shared('handleMax')} /></>}
            <Amount key={`d${settings.sendsPerDay}`} title="رسايل الجهاز في اليوم" about="بعدها الجهاز بيستنى لبكرة." value={settings.sendsPerDay} low={5} high={500} {...shared('sendsPerDay')} />
            <Amount key={`s${settings.autoStrikes}`} title="محاولات كلام ممنوع" about="لو جهاز وصل للعدد ده في يوم، بيقف يوم كامل." value={settings.autoStrikes} low={2} high={50} {...shared('autoStrikes')} />
            <Amount key={`r${settings.autoReporters}`} title="ناس بلّغت عن نفس الجهاز" about="لو وصلوا للعدد ده في شهر، بيقف أسبوع." value={settings.autoReporters} low={2} high={50} {...shared('autoReporters')} />
          </Panel>
        </div>
        {'updateText' in settings && <Update key={`u${settings.minAndroid}${JSON.stringify(settings.updateText)}`} desk={desk} settings={settings} readOnly={readOnly} save={async changes => set(await desk.saveSettings(changes))} />}
        <Both key={`h${JSON.stringify(settings.headline)}`} title="الجملة الرئيسية" about="الكلام الكبير في أول شاشة في الموقع والتطبيق." preview={Poster} max={60} put="انشر الجملة" take="رجّع الأصلية" now={settings.headline} {...shared('headline')} />
        <div className="tmt-stack">
        <Banner key={`n${JSON.stringify(settings.notice)}`} now={settings.notice} {...shared('notice')} />
        <Both key={`q${JSON.stringify(settings.question)}`} title="سؤال مقترح للصفحات" about="التطبيق بيقترح على صاحب الصفحة سؤال يكتبه للناس. لو كتبت سؤال هنا، هيظهر هو الأول لحد ما تشيله." max={100} put="انشر السؤال" take="شيله" now={settings.question} {...shared('question')} />
        </div>
        <div className="tmt-stack">
        <Words key={`b${settings.blockWords.join('|')}`} title="كلمات بتمنع الرسالة" about="الرسالة اللي فيها كلمة من دول مش بتتبعت أصلًا. دي زيادة على القايمة الموجودة في السيرفر." words={settings.blockWords} {...shared('blockWords')} />
        {settings.reservedNames && <Words key={`r${settings.reservedNames.join('|')}`} title="أسامي محدش ياخدها" about="زي اسم شركة أو حد مشهور. أسامي زي official وsupport وtellmetoo واللي شبههم محجوزة لوحدها، وإنت تقدر تدّيها لحد من صفحته." words={settings.reservedNames} {...shared('reservedNames')} />}
        <Words key={`f${settings.filterWords.join('|')}`} title="كلمات محتاجة مراجعة" about="الرسالة بتقف في المراجعة لحد ما تقرر. لو المراجعة مقفولة، بتروح للمتفلتر." words={settings.filterWords} {...shared('filterWords')} />
        </div>
      </div>
    </>
  )
}
