import { useCallback, useState } from 'react'
import { INK, Legend, Lines, Ring } from './charts'
import { Amount, Switch } from './Controls'
import { useAction, useFetched, usePaged } from './hooks'
import { Confirm, Empty, Loading, Paged, Panel, Picture, Problem, Tabs, Who } from './parts'
import { GIFTS, MOVES, ago, count, packLine, packs, when } from './words'

const SPENT = [{ field: 'gift', label: 'هدايا', color: INK[0] }, { field: 'boost', label: 'ظهور في Explore', color: INK[1] }]

export const Moves = ({ rows, onOpen }) => (
  <ul className="tmt-devices">
    {rows.map(row => (
      <li key={row.id}>
        <p><b>{MOVES[row.why] || row.why}</b>{onOpen && <Who handle={row.handle} onUser={() => onOpen(row.uid)} />}<span>{ago(row.at)}</span></p>
        <b className="tmt-delta" data-up={row.delta > 0 || undefined}><bdi dir="ltr">{row.delta > 0 ? '+' : '−'}{count(Math.abs(row.delta))}</bdi></b>
      </li>
    ))}
  </ul>
)

function Boost({ boost, desk, readOnly, onOpen, onStopped }) {
  const { busy, error, run } = useAction()
  const stop = refund => async () => { const fresh = await run(() => desk.stopBoost(boost.id, refund), refund ? 'وقف، والعملات رجعت' : 'الظهور وقف'); if (fresh) onStopped(fresh) }
  return (
    <li className="tmt-answer">
      <p className="tmt-asked" dir="auto">{boost.text || 'الرد ده مبقاش منشور.'}</p>
      {boost.reply && <p className="tmt-replied" dir="auto">{boost.reply}</p>}
      <Picture className="tmt-shot" src={boost.pic} alt="الصورة اللي رد بيها" />
      <footer>
        <Who handle={boost.handle} onUser={() => onOpen(boost.uid)} /><span>دفع {count(boost.coins)} عملة</span><span>لحد {when(boost.ends)}</span>
        <Confirm plain label="وقّفه ورجّع العملات" warn={`هيختفي من أول Explore، و${count(boost.coins)} عملة هترجعله.`} disabled={busy || readOnly} onYes={stop(true)} />
        <Confirm plain label="وقّفه بس" warn="هيختفي من أول Explore، ومش هيرجعله عملات." disabled={busy || readOnly} onYes={stop(false)} />
      </footer>
      <Problem>{error}</Problem>
    </li>
  )
}

function Gifts({ items, readOnly, save }) {
  const [form, setForm] = useState(() => Object.fromEntries(Object.keys(GIFTS).map(kind => { const item = items.find(gift => gift.kind === kind); return [kind, { on: Boolean(item), coins: String(item?.coins ?? 10) }] })))
  const { busy, error, run } = useAction()
  const next = Object.entries(form).filter(([, gift]) => gift.on).map(([kind, gift]) => ({ kind, coins: Number(gift.coins) }))
  const wrong = !next.length || next.some(gift => !Number.isInteger(gift.coins) || gift.coins < 1 || gift.coins > 10000)
  const same = next.length === items.length && next.every(gift => items.some(item => item.kind === gift.kind && item.coins === gift.coins))
  const put = (kind, change) => setForm({ ...form, [kind]: { ...form[kind], ...change } })
  return (
    <form className="tmt-prices" onSubmit={event => { event.preventDefault(); run(() => save(next), 'أسعار الهدايا اتحفظت') }}>
      {Object.entries(GIFTS).map(([kind, name]) => (
        <div key={kind}>
          <label className="tmt-check"><input type="checkbox" checked={form[kind].on} disabled={readOnly} onChange={() => put(kind, { on: !form[kind].on })} /><span><b>{name}</b></span></label>
          <label><input type="number" inputMode="numeric" min={1} max={10000} aria-label={`سعر ${name} بالعملات`} value={form[kind].coins} disabled={readOnly || !form[kind].on} onChange={event => put(kind, { coins: event.target.value })} /> عملة</label>
        </div>
      ))}
      {!same && <button className="tmt-solid" disabled={busy || readOnly || wrong}>احفظ الأسعار</button>}
      {wrong && <p className="tmt-soft">سيب هدية واحدة على الأقل، والسعر من 1 لـ{count(10000)}.</p>}
      <Problem>{error}</Problem>
    </form>
  )
}

// What a pack costs in money is set in Google Play. Here it is only the product's name there and the coins it gives.
function Packs({ items, readOnly, save }) {
  const old = items.map(packLine).join('\n')
  const [text, setText] = useState(old)
  const { busy, error, run } = useAction()
  const next = packs(text)
  return (
    <form className="tmt-form" onSubmit={event => { event.preventDefault(); run(() => save(next), 'الباقات اتحفظت') }}>
      <label className="tmt-wide">كل باقة في سطر: اسمها في Google Play وبعده عدد العملات<textarea dir="ltr" rows={4} placeholder="coins_100 100" value={text} disabled={readOnly} onChange={event => setText(event.target.value)} /></label>
      {!next && <p className="tmt-wide tmt-red">فيه سطر مش مكتوب صح. مثال: <bdi dir="ltr">coins_100 100</bdi></p>}
      <button className="tmt-solid" disabled={busy || readOnly || !next || next.map(packLine).join('\n') === old}>احفظ الباقات</button>
      <Problem>{error}</Problem>
    </form>
  )
}

function Shop({ desk, readOnly }) {
  const { data: settings, failed, reload, set } = useFetched(useCallback(() => desk.settings(), [desk]))
  if (!settings) return failed ? <Problem retry={reload}>{failed}</Problem> : <Loading />
  const shared = key => ({ readOnly, save: async value => set(await desk.saveSettings({ [key]: value })) })
  return (
    <div className="tmt-board tmt-controls">
      <Panel title="الهدايا">
        <Switch title="الهدايا" about="على الردود المنشورة. سيبها مقفولة لحد ما الدفع يتفعّل." on={settings.gifts} {...shared('gifts')} />
        <Gifts key={JSON.stringify(settings.giftItems)} items={settings.giftItems} {...shared('giftItems')} />
      </Panel>
      <div className="tmt-stack">
        <Panel title="الظهور في أول Explore">
          <Switch title="الظهور المدفوع" about="مكتوب عليه إنه مروّج. سيبه مقفول لحد ما الدفع يتفعّل." on={settings.boosts} {...shared('boosts')} />
          <Amount key={`h${settings.boostHour}`} title="سعر الساعة" about="بالعملات." value={settings.boostHour} low={1} high={1000} {...shared('boostHour')} />
          <Amount key={`m${settings.boostMaxHours}`} title="أطول مدة" about="بالساعات، للمرة الواحدة." value={settings.boostMaxHours} low={1} high={168} {...shared('boostMaxHours')} />
        </Panel>
        <Panel title="باقات العملات"><p className="tmt-soft">السعر بالجنيه بيتحدد في Google Play، مش هنا.</p><Packs key={JSON.stringify(settings.coinPacks)} items={settings.coinPacks} {...shared('coinPacks')} /></Panel>
      </div>
    </div>
  )
}

function AllMoves({ desk, onOpen }) {
  const list = usePaged(useCallback(cursor => desk.coinMoves(cursor), [desk]))
  return <Paged list={list} empty="لسه مفيش عملات اتحركت."><Moves rows={list.items} onOpen={onOpen} /></Paged>
}

function Spent({ desk, readOnly, onOpen }) {
  const { data, failed, reload, set } = useFetched(useCallback(() => desk.coins(), [desk]))
  if (!data) return failed ? <Problem retry={reload}>{failed}</Problem> : <Loading />
  const sum = why => Math.abs(data.sums.find(row => row.why === why)?.coins || 0)
  const tiles = [['عملات عند الناس', data.held.coins], ['ناس عندها عملات', data.held.people], ['اتصرف على هدايا', sum('gift')], ['اتصرف على الظهور', sum('boost')], ['خدوها من الإدارة', sum('grant')]]
  return (
    <>
      <p className="tmt-soft">الصرف محسوب في آخر 30 يوم. العملات هنا مش فلوس لحد ما الدفع يتفعّل.</p>
      <dl className="tmt-tiles tmt-short tmt-five">{tiles.map(([name, n]) => <div key={name}><dt>{name}</dt><dd>{count(n)}</dd></div>)}</dl>
      <div className="tmt-board">
        <Panel wide title="العملات اللي اتصرفت"><Legend series={SPENT} /><Lines title="العملات اللي اتصرفت" days={data.days} series={SPENT} /></Panel>
        <Panel title="أكتر هدايا"><Ring title="أنواع الهدايا" unit="هدية" empty="لسه محدش بعت هدية." parts={data.kinds.map(row => ({ label: GIFTS[row.kind] || row.kind, n: row.n }))} /></Panel>
      </div>
      <Panel title="ظاهر دلوقتي في أول Explore">{data.boosts.length ? <ul className="tmt-wall">{data.boosts.map(boost => <Boost key={boost.id} boost={boost} desk={desk} readOnly={readOnly} onOpen={onOpen} onStopped={set} />)}</ul> : <Empty text="محدش مروّج رد دلوقتي." />}</Panel>
    </>
  )
}

const PAGES = [['spent', 'نظرة عامة'], ['prices', 'الأسعار والتشغيل'], ['moves', 'حركة العملات']]
export default function Coins({ desk, readOnly, onOpen, tab, setTab }) {
  const at = PAGES.some(([id]) => id === tab) ? tab : 'spent'
  return (
    <>
      <Tabs label="أقسام العملات" tabs={PAGES} value={at} onChange={setTab} />
      {at === 'spent' && <Spent desk={desk} readOnly={readOnly} onOpen={onOpen} />}
      {at === 'prices' && <Shop desk={desk} readOnly={readOnly} />}
      {at === 'moves' && <><p className="tmt-soft">عشان تدّي حد عملات، افتح صفحته واختار العملات.</p><Panel><AllMoves desk={desk} onOpen={onOpen} /></Panel></>}
    </>
  )
}

// One person's coins: what they have, what happened to them, and giving or taking some.
export function Wallet({ user, desk, readOnly }) {
  const [typed, setTyped] = useState('')
  const [now, setNow] = useState(null)
  const list = usePaged(useCallback(async cursor => { const page = await desk.wallet(user.id, cursor); setNow(page); return page }, [desk, user.id]))
  const { busy, error, run } = useAction()
  const n = Number(typed)
  const wrong = !Number.isInteger(n) || n < 1 || n > 100000
  const move = (sign, done) => async () => { if (await run(() => desk.giveCoins(user.id, sign * n), done)) { setTyped(''); list.reload() } }
  return (
    <div className="tmt-board">
      <div className="tmt-stack">
        <Panel title="رصيده">
          {now ? <p className="tmt-total"><b>{count(now.coins)}</b> عملة</p> : <Loading />}
          <form className="tmt-form" onSubmit={event => event.preventDefault()}>
            <label className="tmt-wide">كام عملة<input type="number" inputMode="numeric" min={1} max={100000} value={typed} onChange={event => setTyped(event.target.value)} /></label>
            <div className="tmt-actions tmt-wide">
              <Confirm key={`g${typed}`} label="ادّيله" warn={`رصيده هيزيد ${count(n)} عملة.`} disabled={busy || readOnly || wrong} onYes={move(1, 'العملات اتضافت')} />
              <Confirm key={`t${typed}`} danger quiet label="خد منه" warn={`رصيده هينقص ${count(n)} عملة.`} disabled={busy || readOnly || wrong || n > (now?.coins ?? 0)} onYes={move(-1, 'العملات اتخصمت')} />
            </div>
            <Problem>{error}</Problem>
          </form>
        </Panel>
        <Panel title="هدايا وصلته">{now?.gifts.length ? <dl className="tmt-pairs">{now.gifts.map(gift => <div key={gift.kind}><dt>{GIFTS[gift.kind] || gift.kind}</dt><dd>{count(gift.n)}</dd></div>)}</dl> : <Empty text="لسه ما وصلتوش هدايا." />}</Panel>
      </div>
      <Panel title="حركة عملاته"><Paged list={list} empty="لسه مفيش عملات اتحركت."><Moves rows={list.items} /></Paged></Panel>
    </div>
  )
}
