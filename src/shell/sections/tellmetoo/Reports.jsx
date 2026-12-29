import { useCallback, useState } from 'react'
import { usePaged, useAction } from './hooks'
import { Confirm, Paged, Picture, Problem, Tabs, Who } from './parts'
import { REASONS, ago, count, detail, merge, place, urgentFirst, when } from './words'

const BAN = {
  message: { ask: 'احظر اللي بعت', warn: 'مش هيقدر يبعت لأي حد على TellMeToo من الجهاز ده لحد ما تفك الحظر.' },
  page: { ask: 'وقّف الصفحة', warn: 'الصفحة هتتقفل وصاحبها هيخرج من حسابه لحد ما ترجّعه.' },
}

// No name here, because nobody has one: a random number on the device, and what the network says about it.
function Sender({ sender, open }) {
  const facts = [['الجهاز', sender.device], ['الـIP', sender.ip && <bdi dir="ltr">{sender.ip}</bdi>], ['شركة النت', sender.isp && <bdi>{sender.isp}</bdi>], ['المكان التقريبي', place(sender)],
    ['بعت', `${count(sender.messages)} رسالة لسه موجودة، على ${count(sender.pages)} صفحة`], ['اتبلّغ عنه', `${count(sender.reports)} مرة`]]
  return (
    <details className="tmt-sender" open={open}>
      <summary>{sender.stopped ? 'اللي بعت، وواقف دلوقتي' : 'اللي بعت'}{sender.reports > 1 ? `، اتبلّغ عنه ${count(sender.reports)} مرات` : ''}</summary>
      <dl className="tmt-facts">{facts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value || 'مش معروف'}</dd></div>)}</dl>
      {sender.stopped?.until && <p>واقف أوتوماتيك لحد {when(sender.stopped.until)}{sender.stopped.note ? `، عشان ${detail(sender.stopped.note)}` : ''}.</p>}
    </details>
  )
}

export function Report({ report, desk, origin, readOnly, onClosed, onUser, as: Box = 'li' }) {
  const { busy, error, run } = useAction()
  const [network, setNetwork] = useState(false)
  const ban = BAN[report.kind] || BAN.message

  const decide = async decision => {
    const done = await run(() => desk.decide(report.id, decision, decision === 'ban' && network).catch(problem => {
      // Closed from the phone or another tab: the row is stale, not broken.
      if (problem.code !== 'not_found') throw problem
      return true
    }), decision === 'dismiss' ? 'البلاغ اتقفل من غير إجراء' : decision === 'remove' ? 'الرد اتشال من الصفحة' : report.kind === 'page' ? 'الصفحة اتوقفت' : 'اللي بعت اتحظر')
    if (done) onClosed(report)
  }

  return (
    <Box className="tmt-report" data-reason={report.reason}>
      <p className="tmt-about">
        <b>{REASONS[report.reason] || report.reason}</b>
        <span>
          {report.answer ? 'رد منشور عند' : report.kind === 'page' ? 'بلاغ عن صفحة' : 'رسالة وصلت لـ'}{' '}
          {report.handle ? <Who handle={report.handle} onUser={onUser} /> : 'حساب اتمسح'}
        </span>
        {report.suspended && <span>الحساب موقوف</span>}
        {report.kind === 'page' && report.handle && !report.suspended && <a href={`${origin}/${report.handle}`} target="_blank" rel="noreferrer">افتح الصفحة</a>}
        <time dateTime={new Date(report.at * 1000).toISOString()}>{ago(report.at)}</time>
      </p>

      {report.answer ? (
        <div className="tmt-text" dir="auto">
          <p className="tmt-asked">{report.answer.text}</p>
          {report.answer.reply && <p>{report.answer.reply}</p>}
          <Picture className="tmt-shot" src={report.answer.pic} alt="الصورة اللي في الرد" />
        </div>
      ) : report.kind === 'page' ? (
        <div className="tmt-text" dir="auto">
          <Picture src={report.avatar} alt="صورة الصفحة وقت البلاغ" />
          <p>{report.name}</p>
          {report.prompt && <p className="tmt-prompt">{report.prompt}</p>}
        </div>
      ) : (
        <p className="tmt-text" dir="auto">{report.text}</p>
      )}

      {report.sender && <Sender sender={report.sender} open={Box !== 'li'} />}

      {report.decision ? (
        <p className="tmt-decided">{report.decision === 'remove' ? 'الرد اتشال من الصفحة' : report.decision === 'ban' ? (report.kind === 'page' ? 'الصفحة اتوقفت' : 'اللي بعت اتحظر') : 'اتساب من غير إجراء'}{report.closed ? `، ${ago(report.closed)}` : ''}</p>
      ) : (
        <div className="tmt-actions">
          {report.answer && <Confirm danger label="شيل الرد" warn="الرد هيختفي من صفحته قدام الناس، والحساب هيفضل شغال." disabled={busy || readOnly} onYes={() => decide('remove')} />}
          <Confirm danger quiet={Boolean(report.answer)} label={ban.ask} warn={ban.warn} disabled={busy || readOnly} onYes={() => decide('ban')}>
            {report.sender?.ip && <label className="tmt-check"><input type="checkbox" checked={network} onChange={event => setNetwork(event.target.checked)} /> ووقّف شبكته كمان لمدة يوم. ممكن يمنع ناس تانية على نفس النت.</label>}
          </Confirm>
          <button type="button" className="tmt-line" disabled={busy || readOnly} onClick={() => decide('dismiss')}>مفيهاش حاجة</button>
        </div>
      )}
      <Problem>{error}</Problem>
    </Box>
  )
}

export default function Reports({ desk, origin, readOnly, summary, onClosed, onUser }) {
  const [status, setStatus] = useState('open')
  const [picked, setPicked] = useState(null)
  const list = usePaged(useCallback(async cursor => {
    if (cursor || status !== 'open') return desk.reports(status, cursor)
    const [page, urgent] = await Promise.all([desk.reports('open'), desk.urgent()])
    return { items: merge(page.items, urgent.items), next: page.next }
  }, [desk, status]))

  // The server counts apart from the list; when the whole queue is on screen, the queue itself is the truer number.
  const open = status === 'open' && list.items && !list.next ? list.items.length : summary?.reports?.open
  const rows = status === 'open' ? urgentFirst(list.items || []) : list.items || []
  // A decision removes its row, and the next one takes its place without another press.
  const at = Math.max(0, rows.findIndex(row => row.id === picked))
  const shown = rows[at]
  const done = report => {
    setPicked(rows[at + 1]?.id ?? rows[at - 1]?.id ?? null)
    list.remove(report.id)
    onClosed()
  }
  return (
    <>
      <Tabs label="الحالة" tabs={[['open', 'مستنية قرار', open], ['closed', 'اتقفلت']]} value={status} onChange={value => { setStatus(value); setPicked(null) }} />
      <Paged list={list} empty={status === 'open' ? 'مفيش بلاغات مستنية.' : 'لسه مفيش بلاغات اتقفلت.'}>
        <div className="tmt-desk">
          <ol className="tmt-queue tmt-panel" aria-label="البلاغات">
            {rows.map(report => (
              <li key={report.id}>
                <button type="button" data-reason={report.reason} aria-current={report === shown || undefined} onClick={() => setPicked(report.id)}>
                  <b>{REASONS[report.reason] || report.reason}</b><time>{ago(report.at)}</time>
                  <span dir="auto">{report.answer ? `رد: ${report.answer.reply || report.answer.text}` : report.kind === 'page' ? `صفحة: ${report.name}` : report.text}</span>
                </button>
              </li>
            ))}
          </ol>
          {shown && <div className="tmt-panel tmt-case"><Report as="article" key={shown.id} report={shown} desk={desk} origin={origin} readOnly={readOnly} onUser={onUser} onClosed={done} /></div>}
        </div>
      </Paged>
      {status === 'closed' && <p className="tmt-quiet">البلاغ بيتمسح بعد 90 يوم من القرار.</p>}
    </>
  )
}
