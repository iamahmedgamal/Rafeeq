import { Download, Info, Smartphone, Star, TrendingUp, Users } from 'lucide-react'
import { BarList, Card, Empty, Stat, fmtNum } from './ui'
import { LineChart } from './LineChart'

// The Play section: the console's own numbers, read from the reports the screen just fetched.
// Layout follows the approved mock-up — six stat cards, one thin «من عندنا» strip (never a card,
// even when the number loads), two chart frames, then what Play does not give us.
export default function PlaySection({ lang = 'ar', model }) {
  const t = (ar, en) => (lang === 'en' ? en : ar)
  if (!model) return null
  const { kpis, audience, countries, unavailable, rafeeqUsers } = model
  const icons = { installs: Download, active: Smartphone, visitors: Users, acquisitions: TrendingUp, conversion: TrendingUp, rating: Star }

  return (
    <section className="space-y-3" data-testid="play-section" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-bold text-nile dark:text-white">{t('أرقام Play Console', 'Play Console numbers')}</p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {t('مباشرة من Console، وتقارير الإحصائيات بتتأخر ٣–٧ أيام.', 'Read from the console; statistics reports lag 3–7 days.')}
          </p>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {model.asOf
            ? <>{t('آخر سحب', 'Last read')} <span dir="ltr" className="rf-num font-semibold text-nile dark:text-white">{model.asOf}</span></>
            : t('لسه ما اتحمّلش', 'Not loaded yet')}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
        {kpis.map(kpi => (
          <Stat
            key={kpi.key}
            lang={lang}
            label={kpi.label}
            value={kpi.value === null || kpi.value === undefined ? '\u2014' : kpi.value}
            foot={kpi.foot || undefined}
            icon={icons[kpi.key]}
          />
        ))}
      </div>

      {/* A number from another source sits on its own line, never inside a Play row: a thin strip,
          not a card, so a single value can never look like a row with pieces missing. */}
      <div className="flex min-h-[60px] flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-line bg-mint-wash/40 px-3 dark:border-night-line dark:bg-night-2/60">
        <div className="flex min-w-0 items-center gap-2">
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-white text-brand dark:bg-brand/20 dark:text-brand-light"><Users size={14} /></span>
          <span className="text-[13px] font-bold text-nile dark:text-white">{t('من عندنا', 'From us')}</span>
          <span className="text-slate-400">·</span>
          <span className="text-[13px] text-slate-600 dark:text-slate-300">{t('مستخدمين رفيق', 'Rafeeq users')}</span>
        </div>
        {rafeeqUsers === null
          ? <span className="rounded-lg border border-dashed border-slate-400 px-2 py-1 text-xs font-bold text-slate-600 dark:border-slate-500 dark:text-slate-300">{t('لسه ما اتحمّلش', 'Not loaded yet')}</span>
          : <span className="rf-num text-lg font-bold text-nile dark:text-white" dir="ltr">{fmtNum(rafeeqUsers, lang)}</span>}
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <Card
          title={t('الجمهور المثبت يوم بيوم', 'Installed audience by day')}
          subtitle={audience ? `${model.audienceFrom} → ${model.audienceTo}` : t('مش متاح', 'Not available')}
        >
          {audience
            ? <LineChart data={audience} lang={lang} label={t('الجمهور المثبت يوم بيوم', 'Installed audience by day')} valueLabel={t('جهاز', 'devices')} />
            : <Empty title={t('مش متاح', 'Not available')} body={t('تقرير التثبيتات مش محمّل، فمفيش منحنى يترسم. الناقص مش صفر.', 'The installs report is not loaded, so there is no line to draw. Missing is not zero.')} />}
        </Card>
        <Card
          title={t('التوزيع بالدولة', 'By country')}
          subtitle={model.countryScope && model.countryScope !== 'all reported' ? model.countryScope : t('الأسواق اللي فيها تثبيتات', 'Markets with installs')}
        >
          {countries.length
            ? <BarList lang={lang} items={countries} />
            : <Empty title={t('مش متاح', 'Not available')} body={t('التقرير المحمّل مش مقسّم بالدولة. محتاج سحب تقرير التثبيتات مقسّم بـ country.', 'The loaded report is not split by country. Pull the installs report with the country dimension.')} />}
        </Card>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <Card title={t('الإصدارات وحالتها', 'Releases and their state')} subtitle={t('من Play Console', 'From Play Console')}>
          {model.releases.length
            ? <ul className="space-y-2 text-[13px]">{model.releases.map(r => (
                <li key={r.version} className="flex items-center justify-between gap-2 border-b border-line pb-2 last:border-0 dark:border-night-line">
                  <span className="rf-num font-bold text-nile dark:text-white" dir="ltr">{r.version}</span>
                  <span className="text-slate-600 dark:text-slate-300">{r.status}</span>
                </li>
              ))}</ul>
            : <Empty title={t('مش متاح', 'Not available')} body={t('Play Developer Reporting API مايوفّرش حالة المراجعة أو الإصدار. الرقمين اللي في الكونسول (اللي في المراجعة واللي لايف) بيتقروا من Play Console بس، ومش بيتخزّنوا هنا عشان ما يبقوش رقم قديم.', 'The Play Developer Reporting API does not expose review or release state. The console\u2019s in-review and live figures are console-only and are not stored here, so they cannot go stale.')} />}
        </Card>
        <Card title={t('التقييمات والمراجعات', 'Ratings and reviews')} subtitle={t('Ratings & reviews · من أول يوم', 'Ratings & reviews · since day one')}>
          {model.rating.state === 'value'
            ? <div className="space-y-2 text-[13px]">
                <div className="flex items-center justify-between border-b border-line pb-2 dark:border-night-line">
                  <span className="text-slate-600 dark:text-slate-300">{t('متوسط التقييم', 'Average rating')}</span>
                  <span className="rf-num font-bold text-nile dark:text-white" dir="ltr">{model.rating.value.toFixed(2)} / 5</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t('آخر يوم في التقرير', 'Latest day in the report')}: <span dir="ltr" className="rf-num">{model.rating.date}</span></p>
              </div>
            : <Empty title={model.rating.state === 'none' ? t('مفيش تقييم', 'No rating yet') : t('مش متاح', 'Not available')} body={t('Play مايعرضش الإجمالي غير لما التطبيق ياخد ٥ تقييمات على الأقل، والتقييم الجديد بيتحجز حوالي ٢٤ ساعة قبل ما يظهر.', 'Play hides the total until the app has five ratings, and a new rating is held about 24 hours before it shows.')} />}
        </Card>
      </div>

      <Card title={t('اللي مش متاح من بلاي', 'What Play does not give us')} subtitle={t('بنكتبه صريح بدل ما نختفي', 'Stated plainly instead of hidden')}>
        <ul className="space-y-2 text-[13px] leading-6 text-slate-600 dark:text-slate-300">
          {(unavailable.length ? unavailable : [{ title: t('كل المصادر محمّلة', 'All sources loaded'), why: '' }]).map(item => (
            <li key={item.title} className="flex gap-2">
              <Info size={14} className="mt-1.5 shrink-0 text-slate-400" />
              <span><b className="font-semibold text-nile dark:text-white">{item.title}</b>{item.why ? ' — ' + item.why : ''}</span>
            </li>
          ))}
        </ul>
      </Card>
    </section>
  )
}
