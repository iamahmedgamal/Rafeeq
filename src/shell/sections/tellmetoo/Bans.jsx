import { useCallback } from 'react'
import { usePaged, useAction } from './hooks'
import { Confirm, Paged, Problem, Who } from './parts'
import { REASONS, ago, detail, when } from './words'

function Ban({ ban, desk, readOnly, onGone, onUser }) {
  const { busy, error, run } = useAction()
  const lift = async () => { if (await run(() => desk.unban(ban.id), 'الحظر اتفك')) onGone() }
  return (
    <li className="tmt-ban-row">
      <p>
        <b>{ban.kind === 'network' ? 'شبكة' : 'جهاز'}</b>{' '}
        {ban.note ? detail(ban.note) : REASONS[ban.reason] || (ban.kind === 'network' ? 'اتوقفت مع حظر جهاز' : 'بلاغ قديم اتمسح')}
        {ban.handle && <>، بعت لـ <Who handle={ban.handle} onUser={onUser} /></>}
        <span> {ban.until ? `لحد ${when(ban.until)}` : `اتحظر ${ago(ban.created)}`}</span>
      </p>
      <Confirm label="فك الحظر" warn={ban.kind === 'network' ? 'الناس اللي على الشبكة دي هتقدر تبعت تاني.' : 'هيقدر يبعت لأي حد تاني من نفس الجهاز.'} disabled={busy || readOnly} onYes={lift} />
      <Problem>{error}</Problem>
    </li>
  )
}

export default function Bans({ desk, readOnly, onUser }) {
  const load = useCallback(cursor => desk.bans(cursor), [desk])
  const list = usePaged(load)
  return (
    <>
      <p className="tmt-quiet">دول ناس بعتت من غير اسم، فمفيش اسم نعرضه. اللي وقف أوتوماتيك بيرجع لوحده في ميعاده. الحسابات الموقوفة هتلاقيها في الناس.</p>
      <Paged list={list} empty="مفيش حد محظور.">
        <ul className="tmt-panel">{list.items?.map(ban => <Ban key={ban.id} ban={ban} desk={desk} readOnly={readOnly} onUser={onUser} onGone={() => list.remove(ban.id)} />)}</ul>
      </Paged>
    </>
  )
}
