import { Download, Globe, Smartphone, Activity } from 'lucide-react'
import { Card, Empty } from './ui'
import { arDateTime } from '../utils/dateFormat.js'
import { toDate } from './analytics'
import { LAUNCH_LABEL, sinceLaunch } from './launchCutoff.js'
import { isDownloadClick } from './eventKinds.js'
import { adminText } from './adminI18n.js'

// Known event kinds written by the app. Anything else is shown with its raw code, never guessed.
const KINDS = {
  landing_visit: ['زيارة للموقع', Globe],
  landing_download: ['ضغط تحميل من الموقع', Download],
  install: ['تثبيت التطبيق', Smartphone]
}
const shortId = uid => typeof uid === 'string' && uid.length >= 4 ? '…' + uid.slice(-4) : null

// Last events (default 50) from the already loaded sample. No new reads.
export default function ActivityTimeline({ events, state, max = 50, lang = 'ar' }) {
  const at = (ar, vars) => adminText(lang, ar, vars)
  const rows = Array.isArray(events)
    ? events.map(e => ({ e, d: toDate(e.ts) })).filter(x => x.d && sinceLaunch(x.d.getTime())).sort((a, b) => b.d - a.d).slice(0, max)
    : null
  return (
    <Card title={at('آخر النشاط {label}', { label: at(LAUNCH_LABEL) })} subtitle={at('أحداث استخدام مسجلة، مش أشخاص فريدين. الأحدث أولاً من العينة المحمّلة.')}>
      {rows === null ? <Empty title={state || at('مش متاح حاليًا')} /> : !rows.length ? <Empty title={at('مفيش أحداث لسه من الإطلاق')} /> : (
        <ul className="divide-y divide-line dark:divide-night-line" data-testid="activity-timeline">
          {rows.map(({ e, d }, i) => {
            const [label, Icon] = KINDS[isDownloadClick(e.p) ? 'landing_download' : e.p] || [null, Activity]
            return (
              <li key={e.id || `${d.getTime()}-${e.p || ''}-${i}`} className="flex items-center gap-3 py-2.5 text-xs">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-paper text-brand dark:bg-night dark:text-mint"><Icon size={14} aria-hidden="true" /></span>
                <span className="min-w-0 flex-1 font-semibold">{label ? at(label) : <bdi dir="ltr">{String(e.p || at('غير معروف'))}</bdi>}</span>
                {shortId(e.u) && <bdi dir="ltr" className="text-slate-600 dark:text-slate-300">{shortId(e.u)}</bdi>}
                <time className="shrink-0 text-slate-500 dark:text-slate-400" dateTime={d.toISOString()}>{arDateTime(d, { lang })}</time>
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}
