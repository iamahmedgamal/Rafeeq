import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createDesk, explain } from './api'
import { REASONS, ago, count, merge, urgentFirst } from './words'

const BAN = {
  message: { ask: 'احظر اللي بعت', warn: 'مش هيقدر يبعت لأي حد على TellMeToo من الجهاز ده، ومفيش رجوع من هنا.' },
  page: { ask: 'وقّف الصفحة', warn: 'الصفحة هتتقفل وصاحبها هيخرج من حسابه، ومفيش رجوع من هنا.' },
}

function Report({ report, readOnly, onDecide }) {
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const ban = BAN[report.kind] || BAN.message
  const closed = Boolean(report.decision)

  const decide = async decision => {
    setBusy(true)
    setError('')
    const problem = await onDecide(report, decision)
    if (problem) {
      setError(problem)
      setBusy(false)
    }
  }

  return (
    <li className="tmt-report" data-reason={report.reason}>
      <p className="tmt-about">
        <b>{REASONS[report.reason] || report.reason}</b>
        <span>{report.kind === 'page' ? 'بلاغ عن صفحة' : 'رسالة وصلت لـ'} {report.handle ? <bdi dir="ltr">/{report.handle}</bdi> : 'حساب اتمسح'}</span>
        {report.suspended && <span>الحساب موقوف</span>}
        <time dateTime={new Date(report.at * 1000).toISOString()}>{ago(report.at)}</time>
      </p>

      {report.kind === 'page' ? (
        <div className="tmt-text" dir="auto">
          <p>{report.name}</p>
          {report.prompt && <p className="tmt-prompt">{report.prompt}</p>}
        </div>
      ) : (
        <p className="tmt-text" dir="auto">{report.text}</p>
      )}

      {closed ? (
        <p className="tmt-decided">{report.decision === 'ban' ? (report.kind === 'page' ? 'الصفحة اتوقفت' : 'اللي بعت اتحظر') : 'اتساب من غير إجراء'}{report.closed ? `، ${ago(report.closed)}` : ''}</p>
      ) : asking ? (
        <div className="tmt-confirm">
          <p>{ban.warn}</p>
          <button type="button" className="tmt-ban" disabled={busy} onClick={() => decide('ban')}>{busy ? 'ثانية…' : `أيوه، ${ban.ask}`}</button>
          <button type="button" className="tmt-plain" disabled={busy} onClick={() => setAsking(false)}>لأ، ارجع</button>
        </div>
      ) : (
        <div className="tmt-actions">
          <button type="button" className="tmt-solid" disabled={busy || readOnly} onClick={() => setAsking(true)}>{ban.ask}</button>
          <button type="button" className="tmt-line" disabled={busy || readOnly} onClick={() => decide('dismiss')}>مفيهاش حاجة</button>
        </div>
      )}
      {error && <p className="tmt-error" role="alert">{error}</p>}
    </li>
  )
}

export default function Desk({ origin, getToken, readOnly }) {
  const desk = useMemo(() => createDesk({ origin, getToken, readOnly }), [origin, getToken, readOnly])
  const [status, setStatus] = useState('open')
  const [summary, setSummary] = useState(null)
  const [list, setList] = useState(null)
  const [next, setNext] = useState(null)
  const [error, setError] = useState('')
  const [loadingMore, setLoadingMore] = useState(false)
  // Two loads can be in the air at once (a tab switch, a window coming back into focus); only the newest may paint.
  const latest = useRef(0)

  const load = useCallback(async () => {
    const turn = ++latest.current
    setError('')
    const [numbers, page, urgent] = await Promise.allSettled([desk.summary(), desk.reports(status), status === 'open' ? desk.urgent() : { items: [] }])
    if (turn !== latest.current) return
    if (numbers.status === 'fulfilled') setSummary(numbers.value)
    if (page.status === 'fulfilled') {
      setList(merge(page.value.items, urgent.value?.items))
      setNext(page.value.next)
    }
    const failed = [page, urgent, numbers].find(result => result.status === 'rejected')
    if (failed) setError(explain(failed.reason))
  }, [desk, status])

  useEffect(() => {
    load()
    window.addEventListener('focus', load)
    return () => {
      latest.current++
      window.removeEventListener('focus', load)
    }
  }, [load])

  const pick = value => {
    if (value === status) return
    setList(null)
    setNext(null)
    setStatus(value)
  }

  const more = async () => {
    const turn = latest.current
    setLoadingMore(true)
    try {
      const page = await desk.reports(status, next)
      if (turn === latest.current) {
        setList(items => merge(items, page.items))
        setNext(page.next)
      }
    } catch (problem) {
      if (turn === latest.current) setError(explain(problem))
    } finally {
      setLoadingMore(false)
    }
  }

  const decide = async (report, decision) => {
    try {
      await desk.decide(report.id, decision)
    } catch (problem) {
      // Closed from the phone or another tab: the row is stale, not broken.
      if (problem.code !== 'not_found') return explain(problem)
    }
    latest.current++ // a load that started before this decision would bring the row back
    setList(items => items.filter(item => item.id !== report.id))
    setSummary(old => old && { ...old, reports: { ...old.reports, open: Math.max(0, old.reports.open - 1) } })
    return ''
  }

  // The server counts once a minute; when the whole queue is on screen, the queue itself is the truer number.
  const open = status === 'open' && list && !next ? list.length : summary?.reports.open
  return (
    <>
      <dl className="tmt-numbers">
        <div><dt>حسابات</dt><dd>{summary ? count(summary.accounts.total) : '—'}</dd><dd className="tmt-small">{summary ? `${count(summary.accounts.week)} في آخر 7 أيام` : ''}</dd></div>
        <div><dt>رسايل</dt><dd>{summary ? count(summary.messages.total) : '—'}</dd><dd className="tmt-small">{summary ? `${count(summary.messages.week)} في آخر 7 أيام` : ''}</dd></div>
        <div><dt>في المتفلتر</dt><dd>{summary ? count(summary.messages.filtered) : '—'}</dd></div>
        <div><dt>حسابات موقوفة</dt><dd>{summary ? count(summary.accounts.suspended) : '—'}</dd></div>
      </dl>

      <section className="tmt-queue" aria-labelledby="tmt-queue-title">
        <header>
          <h2 id="tmt-queue-title">البلاغات</h2>
          <div className="tmt-tabs">
            <button type="button" aria-pressed={status === 'open'} onClick={() => pick('open')}>مستنية قرار{open ? ` (${count(open)})` : ''}</button>
            <button type="button" aria-pressed={status === 'closed'} onClick={() => pick('closed')}>اتقفلت</button>
          </div>
        </header>
        {readOnly && <p className="tmt-note">{explain({ code: 'read_only' })}</p>}
        {error && <p className="tmt-error" role="alert">{error} <button type="button" className="tmt-plain" onClick={load}>جرّب تاني</button></p>}
        {!list && !error && <p className="tmt-quiet">بنجيب البلاغات…</p>}
        {list && !list.length && !error && <p className="tmt-quiet">{status === 'open' ? 'مفيش بلاغات مستنية.' : 'لسه مفيش بلاغات اتقفلت.'}</p>}
        {list?.length > 0 && <ul>{(status === 'open' ? urgentFirst(list) : list).map(report => <Report key={report.id} report={report} readOnly={readOnly} onDecide={decide} />)}</ul>}
        {next && <button type="button" className="tmt-line tmt-more" disabled={loadingMore} onClick={more}>{loadingMore ? 'ثانية…' : 'هات اللي بعدهم'}</button>}
        {status === 'closed' && <p className="tmt-quiet">البلاغ بيتمسح بعد 90 يوم من القرار.</p>}
      </section>
    </>
  )
}
