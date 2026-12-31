import { useCallback, useEffect, useState } from 'react'
import { useAction, useFetched } from './hooks'
import { Confirm, Empty, Loading, Panel, Problem, Tabs } from './parts'
import { ago, count, lines, when } from './words'

// What Google's page sent the owner back with, said in words.
const BACK = {
  ok: 'الإيميل اتربط. تقدر تبعت منه دلوقتي.',
  expired: 'الربط خد وقت طويل أو اتفتح مرتين. دوس "اربط الإيميل" تاني.',
  refused: 'الربط اتلغى من صفحة جوجل.',
  failed: 'جوجل مارجّعتش الإذن. اتأكد إن الـsecret صح وإن الـRedirect URI مكتوب بالظبط، وجرّب تاني.',
  wrong_account: 'الحساب اللي اخترته مش حساب التطبيق. اختار tellmetoo.app@gmail.com وجرّب تاني.',
}
const KINDS = { person: 'لحد', testers: 'للمختبرين', typed: 'لإيميلات', support: 'رد دعم' }

function Link({ state, desk, readOnly, set }) {
  const [id, setId] = useState(state.client?.id || '')
  const [secret, setSecret] = useState('')
  const [copied, setCopied] = useState(false)
  const { busy, error, run } = useAction()
  const save = async event => {
    event.preventDefault()
    const fresh = await run(() => desk.mailClient(id.trim(), secret.trim()), 'اتحفظ')
    if (fresh) { set(fresh); setSecret('') }
  }
  const go = async () => { const out = await run(() => desk.mailStart()); if (out?.url) window.location.assign(out.url) }
  const unlink = async () => { const fresh = await run(() => desk.mailUnlink(), 'الإيميل اتفصل'); if (fresh) set(fresh) }
  const copy = async () => { try { await navigator.clipboard.writeText(state.redirect); setCopied(true) } catch { setCopied(false) } }
  return (
    <Panel title="ربط إيميل التطبيق" wide more={state.linked ? <span className="tmt-soft">مربوط {ago(state.linked)}</span> : null}>
      <p className="tmt-soft">الإيميلات بتطلع من <bdi dir="ltr">{state.address}</bdi> ببلاش عن طريق Gmail. أي حساب تاني بيترفض، عشان إيميلك الشخصي ما يتربطش بالغلط.</p>
      {!state.linked && (
        <details className="tmt-words" open={!state.client}>
          <summary><b>الخطوات في Google Cloud</b></summary>
          <ol className="tmt-steps">
            <li>ادخل <a href="https://console.cloud.google.com/apis/library/gmail.googleapis.com" target="_blank" rel="noreferrer">Gmail API</a> بحساب التطبيق، واختار مشروع TellMeToo، ودوس Enable.</li>
            <li>في <a href="https://console.cloud.google.com/auth/audience" target="_blank" rel="noreferrer">Audience</a> دوس Publish app، عشان الربط مايفصلش بعد أسبوع.</li>
            <li>في <a href="https://console.cloud.google.com/auth/clients" target="_blank" rel="noreferrer">Clients</a> اعمل Web application، وحط الـRedirect URI ده بالظبط:</li>
          </ol>
          <p className="tmt-inline"><code dir="ltr">{state.redirect}</code><button type="button" className="tmt-plain" onClick={copy}>{copied ? 'اتنسخ' : 'انسخ'}</button></p>
        </details>
      )}
      <form className="tmt-form" onSubmit={save}>
        <label>Client ID<input dir="ltr" spellCheck="false" autoComplete="off" value={id} disabled={readOnly} onChange={event => setId(event.target.value)} /></label>
        <label>Client secret<input dir="ltr" type="password" spellCheck="false" autoComplete="new-password" placeholder={state.client ? 'محفوظ. اكتبه تاني لو هتغيّره' : ''} value={secret} disabled={readOnly} onChange={event => setSecret(event.target.value)} /></label>
        <button className="tmt-line" disabled={busy || readOnly || !id.trim() || !secret.trim()}>احفظ</button>
        {state.linked && <p className="tmt-soft tmt-wide">لو غيّرتهم، الإيميل هيتفصل ومحتاج تربطه تاني.</p>}
      </form>
      <div className="tmt-actions">
        {state.client && <button type="button" className={state.linked ? 'tmt-line' : 'tmt-solid'} disabled={busy || readOnly} onClick={go}>{state.linked ? 'اربطه تاني' : 'اربط الإيميل'}</button>}
        {state.linked && <Confirm label="افصل الإيميل" warn="الإيميلات هتقف لحد ما تربطه تاني، والـClient ID والـsecret هيتمسحوا." danger quiet disabled={busy || readOnly} onYes={unlink} />}
      </div>
      {state.client && !state.linked && <p className="tmt-soft">لما تدوس "اربط الإيميل" هتروح لجوجل. اختار حساب التطبيق، ولو طلعلك "Google hasn't verified this app" دوس Advanced وبعدين Go to. ده طبيعي لأنه تطبيقنا إحنا.</p>}
      <Problem>{error}</Problem>
    </Panel>
  )
}

const TO = [['person', 'حد معين'], ['testers', 'المختبرين'], ['typed', 'إيميلات تكتبها']]
function Send({ state, desk, readOnly, set }) {
  const [to, setTo] = useState('person')
  const [handle, setHandle] = useState('')
  const [typed, setTyped] = useState('')
  const [subject, setSubject] = useState('')
  const [text, setText] = useState('')
  const { busy, error, run } = useAction()
  const addresses = [...new Set(lines(typed).map(line => line.trim().toLowerCase()))]
  const who = { person: { handle: handle.trim() }, testers: { testers: true }, typed: { addresses } }[to]
  const ready = subject.trim() && text.trim() && (to !== 'person' || handle.trim()) && (to !== 'typed' || (addresses.length && addresses.length <= 50))
  const left = Math.max(0, state.limit - state.today)
  const send = async () => {
    const out = await run(() => desk.mailSend({ ...who, subject: subject.trim(), text: text.trim() }), 'الإيميل اتبعت')
    if (out) { set(out); setText(''); setSubject('') }
  }
  return (
    <Panel title="ابعت إيميل" wide more={<span className="tmt-soft">اتبعت النهارده {count(state.today)} من {count(state.limit)}</span>}>
      <Tabs label="لمين" tabs={TO} value={to} onChange={setTo} />
      <div className="tmt-form">
        {to === 'person' && <label className="tmt-wide">اليوزرنيم<input dir="ltr" spellCheck="false" placeholder="mona_k" value={handle} disabled={readOnly} onChange={event => setHandle(event.target.value)} /></label>}
        {to === 'testers' && <p className="tmt-soft tmt-wide">كل اللي فتحوا التطبيق على أندرويد من ساعة ما الاختبار المقفول بدأ، ولكل واحد إيميل لوحده. 50 بالكتير.</p>}
        {to === 'typed' && <label className="tmt-wide">كل إيميل في سطر، 50 بالكتير<textarea dir="ltr" rows={3} spellCheck="false" placeholder="name@gmail.com" value={typed} disabled={readOnly} onChange={event => setTyped(event.target.value)} /></label>}
        <label className="tmt-wide">العنوان<input dir="auto" maxLength={120} value={subject} disabled={readOnly} onChange={event => setSubject(event.target.value)} /></label>
        <label className="tmt-wide">الرسالة<textarea dir="auto" rows={6} maxLength={5000} value={text} disabled={readOnly} onChange={event => setText(event.target.value)} /></label>
      </div>
      <div className="tmt-actions">
        <Confirm label="ابعت" yes="أيوه، ابعت" warn={to === 'person' ? 'الإيميل هيوصله على طول، ومينفعش يترجع.' : `كل واحد هيوصله إيميل لوحده، ومينفعش يترجع. فاضل النهارده ${count(left)}.`} disabled={busy || readOnly || !ready} onYes={send} />
      </div>
      <p className="tmt-soft">بيطلع من {state.address} باسم TellMeToo. ده للتواصل مع الناس، مش للإعلانات: جوجل بتقفل الحسابات اللي بتبعت إعلانات كتير.</p>
      <Problem>{error}</Problem>
    </Panel>
  )
}

export default function Mail({ desk, readOnly, limit }) {
  const { data, failed, reload, set } = useFetched(useCallback(() => desk.mail(), [desk]))
  const [back] = useState(() => window.location.hash.match(/[?&]mail=(\w+)/)?.[1] || '')
  // The note is read once, then the address goes back to plain, so a reload does not repeat it.
  useEffect(() => { if (back) window.history.replaceState(null, '', window.location.hash.replace(/\?.*$/, '')) }, [back])
  if (!data) return failed ? <Problem retry={reload}>{failed}</Problem> : <Loading />
  return (
    <>
    {BACK[back] && <p className={back === 'ok' ? 'tmt-soft' : 'tmt-red'} role="status">{BACK[back]}</p>}
    <div className="tmt-board tmt-controls">
      <Link state={data} desk={desk} readOnly={readOnly} set={set} />
      {data.linked && <Send state={data} desk={desk} readOnly={readOnly} set={set} />}
      <Panel title="آخر الإيميلات" wide>
        {data.recent.length ? (
          <div className="tmt-table"><div><table>
            <thead><tr><th scope="col">إمتى</th><th scope="col">النوع</th><th scope="col">لمين</th><th scope="col">العنوان</th><th scope="col">الحالة</th></tr></thead>
            <tbody>{data.recent.map(item => <tr key={item.id}><td>{when(item.at)}</td><td>{KINDS[item.kind] || item.kind}</td><td><bdi dir="ltr">{item.handle ? `/${item.handle}` : item.address}</bdi></td><td dir="auto">{item.subject}</td><td>{item.ok ? 'وصل' : <span className="tmt-red">ماوصلش</span>}</td></tr>)}</tbody>
          </table></div></div>
        ) : <Empty text="لسه مفيش إيميلات اتبعتت." />}
        {limit}
      </Panel>
    </div>
    </>
  )
}
