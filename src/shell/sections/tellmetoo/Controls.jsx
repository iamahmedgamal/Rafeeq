import { useCallback, useContext, useState } from 'react'
import { May, useAction, useFetched } from './hooks'
import { Confirm, Loading, Panel, Problem, Tabs } from './parts'
import Mail from './Mail'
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

// The TellMeToo accounts that hear about new support messages and reports. Usernames, one a line.
function Handles({ now, readOnly, save }) {
  const [text, setText] = useState(now.join('\n'))
  const { busy, error, run } = useAction()
  const next = [...new Set(lines(text).map(line => line.replace(/^[@/]/, '').toLowerCase()))]
  return (
    <form className="tmt-form" onSubmit={event => { event.preventDefault(); run(() => save(next), 'اتحفظ') }}>
      <label className="tmt-wide">اليوزرنيم بتاع كل واحد في سطر<textarea dir="ltr" rows={3} spellCheck="false" placeholder="jimmy" value={text} disabled={readOnly} onChange={event => setText(event.target.value)} /></label>
      {next.length > 10 && <p className="tmt-wide tmt-red">10 أسامي بالكتير.</p>}
      <button className="tmt-solid" disabled={busy || readOnly || next.join('\n') === now.join('\n') || next.length > 10}>احفظ</button>
      <Problem>{error}</Problem>
    </form>
  )
}

// Which emoji people can react with under a published answer, and in what order. One to six, from the server's list.
function Reactions({ catalog, now, readOnly, save }) {
  const [picked, setPicked] = useState(now)
  const { busy, error, run } = useAction()
  const flip = id => setPicked(list => (list.includes(id) ? list.filter(x => x !== id) : list.length < 6 ? [...list, id] : list))
  const same = picked.join() === now.join()
  return (
    <form className="tmt-form" onSubmit={event => { event.preventDefault(); run(() => save(picked), 'الإيموجي اتحفظت') }}>
      <p className="tmt-soft tmt-wide">دوس على الإيموجي عشان تختارها أو تشيلها. بتظهر في التطبيق بالترتيب اللي اخترته بيه، ومن 1 لـ6.</p>
      <div className="tmt-emoji tmt-wide" role="group" aria-label="الإيموجي">
        {Object.entries(catalog).map(([id, emoji]) => {
          const at = picked.indexOf(id)
          return (
            <button key={id} type="button" aria-pressed={at >= 0} aria-label={`${emoji}${at >= 0 ? `، رقم ${at + 1}` : ''}`} disabled={readOnly || (at < 0 && picked.length >= 6)} onClick={() => flip(id)}>
              <span aria-hidden="true">{emoji}</span>{at >= 0 && <small>{at + 1}</small>}
            </button>
          )
        })}
      </div>
      <p className="tmt-wide" aria-live="polite">{picked.length ? <>هيظهروا كده: <span className="tmt-emoji-row">{picked.map(id => catalog[id]).join(' ')}</span></> : <span className="tmt-red">اختار واحدة على الأقل.</span>}</p>
      <div className="tmt-actions tmt-wide">
        <button className="tmt-solid" disabled={busy || readOnly || same || !picked.length}>احفظ الإيموجي</button>
        {!same && <button type="button" className="tmt-line" disabled={busy} onClick={() => setPicked(now)}>رجّع زي ما كانت</button>}
      </div>
      <Problem>{error}</Problem>
    </form>
  )
}

// The app's own word lists. A word tapped here stops counting, and comes back with a second tap.
const BUILT = { sexual: ['كلام جنسي', 'الرسالة اللي فيها كلمة منهم مش بتتبعت.'], insults: ['شتيمة', 'الرسالة بتستنى المراجعة، أو بتروح للمتفلتر لو المراجعة مقفولة.'] }
function BuiltWords({ builtin, allowed, readOnly, save }) {
  const { busy, error, run } = useAction()
  const flip = word => run(() => save(allowed.includes(word) ? allowed.filter(w => w !== word) : [...allowed, word]), allowed.includes(word) ? 'الكلمة رجعت للفلتر' : 'الكلمة بقت مسموحة')
  return (
    <>
      {Object.entries(BUILT).filter(([kind]) => builtin[kind]).map(([kind, [title, about]]) => {
        const list = builtin[kind], off = list.filter(w => allowed.includes(w)).length
        return (
          <details key={kind} className="tmt-words">
            <summary><b>{title}</b> <span className="tmt-soft">{count(list.length - off)} كلمة شغالة{off ? `، ومسموح منها ${count(off)}` : ''}</span></summary>
            <p className="tmt-soft">{about} دوس على أي كلمة عشان تسمح بيها، ودوس تاني عشان ترجّعها.</p>
            <div className="tmt-chips">
              {list.map(word => <button key={word} type="button" aria-pressed={!allowed.includes(word)} disabled={busy || readOnly} onClick={() => flip(word)}>{word}</button>)}
            </div>
          </details>
        )
      })}
      <Problem>{error}</Problem>
    </>
  )
}

// How the line looks on the yellow first screen, so its length is judged before anyone sees it.
const Poster = ({ text }) => <p className="tmt-poster tmt-wide" aria-hidden="true">{text || 'خلّي الناس تقولك اللي مش هتقوله في وشك'}</p>

const TALK = [
  ['sending', 'إرسال الرسايل', 'الناس تقدر تبعت رسايل للصفحات.', 'كل الصفحات هتبطل تستقبل رسايل لحد ما تفتحه تاني.'],
  ['signups', 'الحسابات الجديدة', 'أي حد يقدر يعمل حساب.', 'محدش جديد هيعرف يسجّل. اللي عنده حساب هيفضل شغال عادي.'],
  ['undo', 'إلغاء الرسالة بعد الإرسال', 'اللي بعت يقدر يتراجع في أول كام ثانية.'],
  ['pictures', 'رفع الصور', 'صورة البروفايل والرد بصورة. الصور القديمة بتفضل ظاهرة لو قفلته.'],
  ['voice', 'الرد بالصوت', 'لمشتركين Plus.'],
  ['hiddenWords', 'الكلمات المخفية', 'كل واحد يكتب كلمات مش عايز يشوفها. لو قفلته، الكلمات القديمة بتفضل شغالة.'],
  ['support', 'رسايل الدعم', 'الناس تكتبلك من الإعدادات، وترد عليهم من صفحة الدعم.'],
]
const PAGE = [
  ['promptLinks', 'لينكات بسؤال', 'صاحب الصفحة يعمل لينك لكل سؤال وينزّله ستوري.'],
  ['storyTemplates', 'قوالب الستوري', 'أشكال جاهزة لصورة اللينك والردود.'],
  ['cards', 'كروت الأسئلة الجاهزة', 'صاحب الصفحة يختار كارت بسؤال ولون بدل ما يكتب.'],
  ['selfAsk', 'اسأل نفسك', 'صاحب الصفحة يكتب سؤال لنفسه ويرد عليه.'],
  ['likesSort', 'ترتيب بالأكثر لايكات', 'الردود في صفحة أي حد تترتّب بعدد اللايكات بدل الأحدث.'],
  ['sentBox', 'الردود على أسئلتك', 'قايمة جوه التطبيق بالردود على الأسئلة اللي بعتها اليوزر بنفسه.'],
  ['instagram', 'زرار إنستجرام', 'بيبعت الصورة لإنستجرام على طول. لو قفلته، المشاركة العادية بتفضل.'],
]
const SOCIAL = [
  ['explore', 'Explore', 'صفحة اكتشاف الردود والناس.'],
  ['follows', 'المتابعة', 'متابعة ناس جديدة.'],
  ['likes', 'اللايكات', 'الإعجاب بالردود المنشورة.'],
  ['likers', 'صاحب الرد يشوف مين عمل لايك', 'وإشعار اللايك بيقول اسم اللي عمله. لو قفلته، بيشوف العدد بس.'],
  ['reactions', 'التفاعل بالإيموجي', 'ضحك وتصفيق وغيره على الردود المنشورة.'],
  ['polls', 'الاستطلاعات', 'سؤال باختيارات أو صور، والتصويت مجهول.'],
  ['randomAsk', 'سؤال لحد عشوائي', 'زرار بيفتح صفحة حد من اللي ظاهرين في Explore عشان تسأله.'],
  ['birthdays', 'عيد الميلاد', 'اللي يكتب يوم ميلاده بياخد تهنئة، ومحدش غيره بيشوفه.'],
  ['notInterested', 'مش مهتم', 'أي حد يقدر يخفي رد من Explore عنده.'],
]
const HABITS = [
  ['daily', 'الأسئلة اليومية', 'سؤال جديد كل يوم لكل واحد من بنك الأسئلة.'],
  ['streak', 'الستريك', 'عدد الأيام ورا بعض اللي رد فيها على سؤال.'],
]
const REWARDS = [
  ['badges', 'الأوسمة', 'على الردود واللايكات والستريك والدعوات.'],
  ['visitors', 'عدد الزوار', 'صاحب Plus بيشوف كام حد فتح صفحته، من غير أسماء.'],
  ['weekly', 'ملخص الأسبوع', 'بيظهر لكل واحد مرة في الأسبوع بأرقامه.'],
  ['invites', 'الدعوات', 'اللي يجيب صاحبه بياخد مكافأة أول ما صاحبه يرد على سؤال.'],
]
const PHONE = [
  ['widget', 'الويدجت', 'عدد الرسايل الجديدة على الشاشة الرئيسية. لو قفلته بيفتح التطبيق بس.'],
  ['appLock', 'قفل التطبيق بالبصمة', 'اختياري لكل واحد من الإعدادات. لو قفلته، التطبيق بيفتح للكل من غير بصمة.'],
  ['ratePrompt', 'طلب التقييم', 'بيظهر مرة واحدة بعد أسبوع استخدام.'],
]
const LINKS = [
  ['filterLinks', 'اللينكات', 'الرسالة اللي فيها لينك بتروح للمتفلتر.'],
  ['filterNumbers', 'أرقام التليفونات', 'الرسالة اللي فيها رقم طويل بتروح للمتفلتر.'],
]
const GUARDS = [
  ['holdFlagged', 'مراجعة الشتيمة', 'الرسايل اللي فيها شتيمة بتستنى قرارك يوم. لو قفلته بتروح للمتفلتر على طول.'],
  ['photoCheck', 'مراجعة الصور', 'برنامج ببلاش بيبص على الصور المنشورة، واللي يشك فيها بتستخبى لحد قرارك.'],
]
const REPORTING = [['crashes', 'تقارير الأعطال', 'التطبيق يبعتلك لو وقع، من غير بيانات اليوزر.']]
const ADS = [
  ['ads', 'الإعلانات', 'بانر صغير في Explore، وإعلان بمكافأة. مشتركين Plus مش بيشوفوا إعلانات.'],
  ['streakAds', 'رجوع الستريك بإعلان', 'اللي يتفرج على إعلان يرجّع يوم فاته. محتاج الإعلانات تكون مفتوحة.'],
]
const ALERTS = [
  ['alertSupport', 'رسالة دعم جديدة', 'إشعار على الموبايل أول ما حد يكتب للدعم.'],
  ['alertReports', 'بلاغ جديد', 'إشعار على الموبايل أول ما حد يبلّغ عن رسالة أو صفحة.'],
]
const SENDERS = [
  ['replyPush', 'قولّي لما يرد', 'اللي بعت سؤال، من الموقع أو من التطبيق، يقدر يطلب إشعار لما صاحب الصفحة يرد.'],
  ['appPrompt', 'زرار "حمّل التطبيق"', 'بيظهر للي بيبعت من الموقع بعد ما يبعت. سيبه مقفول طول ما التطبيق في الاختبار المقفول.'],
]
const STORE = /^https:\/\/(play\.google\.com\/|tellmetoo\.pages\.dev\/)/

// Where the "get the app" button goes. Only Google Play or our own site, so nobody is sent somewhere strange.
function AppLink({ now, readOnly, save }) {
  const [typed, setTyped] = useState(now)
  const { busy, error, run } = useAction()
  const next = typed.trim()
  const wrong = !STORE.test(next) || next.length > 200
  return (
    <form className="tmt-form" onSubmit={event => { event.preventDefault(); run(() => save(next), 'اللينك اتحفظ') }}>
      <label className="tmt-wide">لينك الزرار<input dir="ltr" type="url" spellCheck="false" autoComplete="off" maxLength={200} value={typed} disabled={readOnly} onChange={event => setTyped(event.target.value)} /></label>
      {wrong && <p className="tmt-wide tmt-red">لازم يبدأ بـ https://play.google.com/ أو https://tellmetoo.pages.dev/</p>}
      <button className="tmt-solid" disabled={busy || readOnly || wrong || next === now}>احفظ اللينك</button>
      <Problem>{error}</Problem>
    </form>
  )
}

const SALE = [['plusSale', 'بيع Plus', 'زرار الاشتراك في تطبيق أندرويد. الدفع بيحصل من Google Play.']]
const PAGES = [['features', 'المميزات'], ['look', 'الشكل والكلام'], ['guard', 'الحماية'], ['app', 'الحدود والتحديث'], ['money', 'الإعلانات وPlus'], ['mail', 'الإيميل']]

// Google gives everyone the same practice codes under this number. They show a sample ad and earn nothing.
const PRACTICE = 'ca-app-pub-3940256099942544/'
const CODE = /^ca-app-pub-\d{16}\/\d{10}$/
function AdCodes({ settings, readOnly, save }) {
  const [form, setForm] = useState({ adBanner: settings.adBanner, adRewarded: settings.adRewarded })
  const { busy, error, run } = useAction()
  const keys = Object.keys(form)
  const next = Object.fromEntries(keys.map(key => [key, form[key].trim()]))
  const wrong = keys.some(key => !CODE.test(next[key]))
  const same = keys.every(key => next[key] === settings[key])
  const field = (key, title) => <label className="tmt-wide">{title}<input dir="ltr" spellCheck="false" autoComplete="off" maxLength={60} value={form[key]} disabled={readOnly} onChange={event => setForm({ ...form, [key]: event.target.value })} /></label>
  return (
    <Panel title="أكواد AdMob">
      <p className="tmt-soft">{keys.some(key => settings[key].startsWith(PRACTICE)) ? 'دلوقتي فيه أكواد تجريبية من جوجل: بتعرض إعلان للتجربة ومش بتجيب فلوس. حط أكوادك من حساب AdMob قبل ما تفتح الإعلانات للناس.' : 'الأكواد دي من حساب AdMob بتاعك.'}</p>
      <form className="tmt-form" onSubmit={event => { event.preventDefault(); run(() => save(next), 'الأكواد اتحفظت') }}>
        {field('adBanner', 'كود البانر')}
        {field('adRewarded', 'كود الإعلان بمكافأة')}
        {wrong && <p className="tmt-wide tmt-red">الكود بيبقى كده: ca-app-pub وبعدها 16 رقم، وشرطة مايلة، وبعدها 10 أرقام.</p>}
        <button className="tmt-solid" disabled={busy || readOnly || same || wrong}>احفظ الأكواد</button>
        <Problem>{error}</Problem>
      </form>
    </Panel>
  )
}

export default function Controls({ desk, readOnly, tab, setTab }) {
  const { data: settings, failed, reload, set } = useFetched(useCallback(() => desk.settings(), [desk]))
  const may = useContext(May)
  if (!settings) return failed ? <Problem retry={reload}>{failed}</Problem> : <Loading />

  const save = key => async value => { set(await desk.saveSettings({ [key]: value })) }
  const shared = key => ({ readOnly, save: save(key) })
  const switches = list => list.filter(([key]) => key in settings).map(([key, title, about, warn]) => <Switch key={key} title={title} about={about} warn={warn} on={settings[key]} {...shared(key)} />)
  // Typed again from the server's value after each save, so the box never shows a number that was not kept.
  const amount = (key, title, about, low, high) => key in settings && <Amount key={`${key}${settings[key]}`} title={title} about={about} value={settings[key]} low={low} high={high} {...shared(key)} />
  const words = (key, title, about) => settings[key] && <Words key={`${key}${settings[key].join('|')}`} title={title} about={about} words={settings[key]} {...shared(key)} />
  // Where the money comes from is the owner's alone; the server refuses anyone else.
  const pages = PAGES.filter(([id]) => (id !== 'money' || (may('owner') && 'ads' in settings)) && (id !== 'mail' || (may('owner') && 'mailPerDay' in settings)))
  const at = pages.some(([id]) => id === tab) ? tab : 'features'
  return (
    <>
      <Tabs label="أقسام التحكم" tabs={pages} value={at} onChange={setTab} />
      <p className="tmt-soft">أي تغيير هنا بيوصل للموقع والتطبيق في خلال دقيقة، من غير تحديث.</p>
      {at === 'features' && (
        <div className="tmt-board tmt-controls">
          <Panel title="الحسابات والرسايل">
            {switches(TALK)}
            {settings.undo && amount('undoSeconds', 'مدة إلغاء الرسالة', 'بالثواني. الإشعار بيوصل لصاحب الصفحة بعدها.', 3, 15)}
          </Panel>
          <Panel title="الاكتشاف والتفاعل">{switches(SOCIAL)}</Panel>
          {settings.reactions && settings.reactionCatalog && settings.reactionSet && (
            <Panel title="إيموجي التفاعل">
              <Reactions key={settings.reactionSet.join()} catalog={settings.reactionCatalog} now={settings.reactionSet} {...shared('reactionSet')} />
            </Panel>
          )}
          <Panel title="صفحة اليوزر والمشاركة">{switches(PAGE)}</Panel>
          <Panel title="الأسئلة والستريك">
            {switches(HABITS)}
            {amount('streakMaxDays', 'أيام ينفع ترجع', 'لو فوّت أكتر من كده، الستريك مش بيرجع غير من عندك.', 0, 7)}
            {amount('plusFreezes', 'أيام حماية مع Plus', 'في الشهر. بتتحسب لوحدها لما يفوّت يوم.', 0, 10)}
          </Panel>
          <Panel title="المكافآت">
            {switches(REWARDS)}
            {amount('inviteFreezes', 'مكافأة الدعوة: أيام حماية', 'لكل صاحب سجّل ورد على سؤال.', 0, 5)}
            {amount('invitePlusDays', 'مكافأة الدعوة: أيام Plus', '0 يعني من غير Plus.', 0, 30)}
          </Panel>
          {'widget' in settings && <Panel title="تطبيق أندرويد">{switches(PHONE)}</Panel>}
          {'replyPush' in settings && (
            <Panel title="اللي بيبعت من الموقع">
              {switches(SENDERS)}
              {settings.appPrompt && 'appUrl' in settings && <AppLink key={settings.appUrl} now={settings.appUrl} {...shared('appUrl')} />}
            </Panel>
          )}
        </div>
      )}
      {at === 'look' && (
        <div className="tmt-board tmt-controls">
          <Both key={`h${JSON.stringify(settings.headline)}`} title="الجملة الرئيسية" about="الكلام الكبير في أول شاشة في الموقع والتطبيق." preview={Poster} max={60} put="انشر الجملة" take="رجّع الأصلية" now={settings.headline} {...shared('headline')} />
          <Banner key={`n${JSON.stringify(settings.notice)}`} now={settings.notice} {...shared('notice')} />
          <Both key={`q${JSON.stringify(settings.question)}`} title="سؤال مقترح للصفحات" about="التطبيق بيقترح على صاحب الصفحة سؤال يكتبه للناس. لو كتبت سؤال هنا، هيظهر هو الأول لحد ما تشيله." max={100} put="انشر السؤال" take="شيله" now={settings.question} {...shared('question')} />
          {'senderNote' in settings && <Both key={`s${JSON.stringify(settings.senderNote)}`} title="سطر للي بيبعت من الموقع" about="سطر زيادة بيظهر للي بيبعت سؤال من الموقع، تحت مكان الكتابة. مثلًا تنبيه أو نصيحة." max={200} put="انشر السطر" take="شيله" now={settings.senderNote} {...shared('senderNote')} />}
          <Panel title="ألوان الصفحات"><p className="tmt-soft">الألوان اللي أصحاب الصفحات يقدروا يختاروا منها.</p><Colours themes={settings.themes} {...shared('themes')} /></Panel>
        </div>
      )}
      {at === 'guard' && (
        <div className="tmt-board tmt-controls">
          <Panel title="المراجعة قبل ما الناس تشوف">{switches(GUARDS)}</Panel>
          {'alertTo' in settings && (
            <Panel title="إشعار للفريق على الموبايل">
              <p className="tmt-soft">الإشعار بيوصل لحسابات TellMeToo دي في التطبيق. بيقول نوع الحاجة بس، والكلام نفسه بيفضل هنا. واحد من كل نوع كل ربع ساعة بالكتير.</p>
              {switches(ALERTS)}
              <Handles key={settings.alertTo.join('|')} now={settings.alertTo} {...shared('alertTo')} />
            </Panel>
          )}
          <Panel title="وقف الأجهزة لوحده">
            {amount('sendsPerHour', 'أسئلة الجهاز في الساعة', 'أقصى عدد أسئلة مجهولة يبعتها جهاز واحد في ساعة، لكل الصفحات مع بعض. بعدها بيستنى الساعة اللي بعدها.', 1, 200)}
            {amount('sendsPerDay', 'رسايل الجهاز في اليوم', 'بعدها الجهاز بيستنى لبكرة.', 5, 500)}
            {amount('autoStrikes', 'محاولات كلام ممنوع', 'لو جهاز وصل للعدد ده في يوم، بيقف يوم كامل.', 2, 50)}
            {amount('autoReporters', 'ناس بلّغت عن نفس الجهاز', 'لو وصلوا للعدد ده في شهر، بيقف أسبوع.', 2, 50)}
          </Panel>
          {settings.builtinWords ? (
            <>
              <Panel title="فلتر الكلام" wide>
                <p className="tmt-soft">كل رسالة بتتفحص قبل ما توصل. ده اللي بيحصل لكل نوع، وتقدر تغيّر أي حاجة من هنا.</p>
                <dl className="tmt-filter">
                  <div data-kind="block"><dt>ممنوع، مش بيتبعت</dt><dd>كلام جنسي، وكلماتك الممنوعة. استغلال الأطفال والتهديد ممنوعين على طول، ومش بيتقفلوا.</dd></div>
                  <div data-kind="hold"><dt>{settings.holdFlagged ? 'بيستنى مراجعتك' : 'بيروح للمتفلتر'}</dt><dd>الشتيمة، وكلماتك اللي محتاجة مراجعة.{settings.filterLinks || settings.filterNumbers ? ` ${[settings.filterLinks && 'اللينكات', settings.filterNumbers && 'أرقام التليفونات'].filter(Boolean).join(' و')} بتروح للمتفلتر على طول.` : ''}</dd></div>
                  <div data-kind="allow"><dt>مسموح</dt><dd>{settings.allowWords?.length ? `${count(settings.allowWords.length)} كلمة من الكلمات الجاهزة قفلتها: ${settings.allowWords.join('، ')}` : 'كل الكلمات الجاهزة شغالة.'}</dd></div>
                </dl>
                <BuiltWords key={(settings.allowWords || []).join('|')} builtin={settings.builtinWords} allowed={settings.allowWords || []} {...shared('allowWords')} />
              </Panel>
              <Panel title="اللينكات والأرقام">{switches(LINKS)}</Panel>
            </>
          ) : null}
          {words('blockWords', 'كلمات بتمنع الرسالة', 'الرسالة اللي فيها كلمة من دول مش بتتبعت أصلًا. دي زيادة على القايمة الموجودة في السيرفر.')}
          {words('filterWords', 'كلمات محتاجة مراجعة', 'الرسالة بتقف في المراجعة لحد ما تقرر. لو المراجعة مقفولة، بتروح للمتفلتر.')}
        </div>
      )}
      {at === 'money' && (
        <div className="tmt-board tmt-controls">
          <div className="tmt-stack">
            <Panel title="الإعلانات">
              {switches(ADS)}
              <p className="tmt-soft">سيبها مقفولة لحد ما تعمل حساب AdMob وتحط أكواده هنا.</p>
            </Panel>
            <Panel title="Plus">
              {switches(SALE)}
              <p className="tmt-soft">سيبه مقفول لحد ما اشتراك Plus يتعمل في حساب Google Play. السعر بيتحدد هناك.</p>
            </Panel>
          </div>
          <AdCodes key={`${settings.adBanner}${settings.adRewarded}`} settings={settings} readOnly={readOnly} save={async changes => set(await desk.saveSettings(changes))} />
        </div>
      )}
      {at === 'mail' && <Mail desk={desk} readOnly={readOnly} limit={amount('mailPerDay', 'أقصى إيميلات في اليوم', 'جوجل بتسمح بحوالي 500 في اليوم للحساب المجاني. خليه أقل من كده بشوية.', 1, 450)} />}
      {at === 'app' && (
        <div className="tmt-board tmt-controls">
          <Panel title="الحدود">
            {amount('maxMessage', 'أطول رسالة', 'عدد الحروف في الرسالة الواحدة.', 50, 500)}
            {amount('voiceSeconds', 'أطول رد صوتي', 'بالثواني.', 5, 60)}
            {amount('handleMin', 'أقصر يوزرنيم', 'للحسابات الجديدة. اللي عنده أقصر بيفضل شغال.', 3, 10)}
            {amount('handleMax', 'أطول يوزرنيم', 'للحسابات الجديدة.', 12, 24)}
            {amount('handleDays', 'تغيير اليوزرنيم', 'كل كام يوم اليوزر يقدر يغيّر اليوزرنيم بتاعه، وده نفسه آخر لينك صفحته. الاسم اللي بيظهر بيتغيّر في أي وقت. 0 يقفل التغيير.', 0, 365)}
            {switches(REPORTING)}
          </Panel>
          {'updateText' in settings && <Update key={`u${settings.minAndroid}${JSON.stringify(settings.updateText)}`} desk={desk} settings={settings} readOnly={readOnly} save={async changes => set(await desk.saveSettings(changes))} />}
          {words('reservedNames', 'أسامي محدش ياخدها', 'زي اسم شركة أو حد مشهور. أي اسم تكتبه هنا ودوس حفظ، محدش يقدر يسجّل بيه. أسامي زي official وsupport وtellmetoo والقايمة الجاهزة تحت محجوزة لوحدها، وإنت تقدر تدّي أي اسم منهم لصاحبه من صفحته.')}
          {settings.builtinNames && (
            <Panel title="الأسامي المحجوزة الجاهزة">
              <p className="tmt-soft">{count(settings.builtinNames.length)} اسم مهم محجوز من غير ما تعمل حاجة: تطبيقات، بنوك ومحافظ، شركات موبايل، أندية، ماركات، ومشاهير مصريين وعرب وأجانب. والأسامي الشبيهة ليهم محجوزة برضه، حتى لو فيها شَرطة أو رقم مكان حرف. اللي كان واخد اسم منهم قبل كده بيفضل معاه.</p>
              <details className="tmt-words">
                <summary><b>شوف القايمة</b></summary>
                <ul className="tmt-chips tmt-names">{settings.builtinNames.map(name => <li key={name} dir="ltr">{name}</li>)}</ul>
              </details>
            </Panel>
          )}
        </div>
      )}
    </>
  )
}
