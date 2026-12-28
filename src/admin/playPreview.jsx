// Renders the shipped PlaySection component outside the admin shell, so the section can be inspected
// at real widths without a signed-in session. The figures below are the ones Play Console reported at
// 12:50 on 28 Dec 2026; daily installs are not in that read, so the 28-day total sits on one row and
// the daily line uses the installed-audience series that was read.
import { createRoot } from 'react-dom/client'
import '../index.css'
import PlaySection from './PlaySection'
import { LineChart } from './LineChart'
import { buildPlaySection } from './playSectionModel'

const audience = [12, 10, 10, 10, 11, 11, 10, 10, 8, 11]
const days = ['2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26']

const installs = {
  kind: 'installs',
  through: '2026-12-26',
  source: 'Play Developer Reporting API',
  rows: days.map((date, i) => ({
    date,
    scope: 'all reported',
    metrics: { installs: i === days.length - 1 ? 19 : null, uninstalls: null, active: audience[i] },
  })),
}
const countryReport = {
  kind: 'installs',
  through: '2026-12-26',
  source: 'Play Developer Reporting API · country',
  rows: [['country: Egypt', 5], ['country: United Kingdom', 4], ['country: Kuwait', 1], ['country: United States', 1]].map(([scope, installs]) => ({
    date: '2026-12-26',
    scope,
    metrics: { installs, active: null },
  })),
}
const ratings = {
  kind: 'ratings',
  through: '2026-12-26',
  source: 'Play Developer Reporting API',
  rows: days.map(date => ({ date, scope: 'all reported', metrics: { dailyRating: null, totalRating: null } })),
}

const params = new URLSearchParams(location.search)
document.documentElement.classList.toggle('dark', params.get('theme') === 'dark')

const model = buildPlaySection({
  reports: [installs, countryReport, ratings],
  loadedAt: '2026-12-28T10:50:00Z',
  status: 'ready',
  rafeeqUsers: null,
  lang: 'ar',
})

// Two extra frames with the same component: a 30-day range and a 10-day one, to see the date labels
// under the line after the shared chart's label fitting changed.
const month = Array.from({ length: 30 }, (_, i) => ({ x: `2026-12-${String(i + 1).padStart(2, '0')}`, y: 8 + ((i * 7) % 13) }))

createRoot(document.getElementById('root')).render(
  <div className="min-h-screen bg-paper px-3 py-4 dark:bg-night">
    <div className="mx-auto max-w-6xl space-y-3">
      <PlaySection lang="ar" model={model} />
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="rounded-xl border border-line bg-white p-4 dark:border-night-line dark:bg-night-2">
          <p className="mb-2 text-[13px] font-semibold text-nile dark:text-white">LineChart · 30 يوم</p>
          <LineChart data={month} label="30" valueLabel="جهاز" />
        </div>
        <div className="rounded-xl border border-line bg-white p-4 dark:border-night-line dark:bg-night-2">
          <p className="mb-2 text-[13px] font-semibold text-nile dark:text-white">LineChart · 10 أيام</p>
          <LineChart data={model.audience} label="10" valueLabel="جهاز" />
        </div>
      </div>
    </div>
  </div>
)
