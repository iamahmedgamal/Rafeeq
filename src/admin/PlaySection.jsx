import { Download, Info, MessageSquare, Smartphone, Star, TrendingUp, Users } from 'lucide-react'
import { BarList, Card, Empty, fmtNum } from './ui'
import { LineChart } from './LineChart'
import { ageLabel, snapshotAge } from './playSnapshot'
import { playStamp } from './playSectionModel'

// The Play section: the console's own numbers, read from the reports the screen just fetched.
// Layout follows the approved mock-up — six stat cards, one thin «من عندنا» strip (never a card,
// even when the number loads), two chart frames, then the written reviews and what Play does not give.
export default function PlaySection({ lang = 'ar', model }) {
  const t = (ar, en) => (lang === 'en' ? en : ar)
  if (!model) return null
  const { kpis, audience, countries, unavailable, rafeeqUsers, reviews } = model
  const icons = { installs: Download, active: Smartphone, visitors: Users, acquisitions: TrendingUp, conversion: TrendingUp, rating: Star }

  return (
    <section className="space-y-3" data-testid="play-section" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-bold text-nile dark:text-white">{t('أرقام Play Console', 'Play Console numbers')}</p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {t('مباشرة من Console، وتقارير الإحصائيات بتتأخر 3–7 أيام.', 'Read from the console; statistics reports lag 3–7 days.')}
          </p>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {model.asOf
            ? <>{t('آخر سحب', 'Last read')} <span className="rf-num font-semibold text-nile dark:text-white">{model.asOf}</span></>
            : t('لسه ما اتحمّلش', 'Not loaded yet')}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
        {kpis.map(kpi => <PlayTile key={kpi.key} lang={lang} kpi={kpi} icon={icons[kpi.key]} />)}
      </div>

      {/* A number from another source sits on its own line, never inside a Play row: a thin strip,
          not a card, so a single value can never look like a row with pieces missing. */}
      <div className="flex min-h-[60px] flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-line bg-mint-wash/40 px-3 dark:border-night-line dark:bg-night-2/60">
        <div className="flex min-w-0 items-center gap-2">
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-white text-brand dark:bg-brand/20 dark:text-brand-light"><Users size={14} /></span>
          <span className="text-[13px] font-bold text-nile dark:text-white">{t('من عندنا', 'From us')}</span>
          <span className="text-slate-500 dark:text-slate-400">·</span>
          <span className="text-[13px] text-slate-600 dark:text-slate-300">{t('مستخدمين رفيق', 'Rafeeq users')}</span>
        </div>
        {rafeeqUsers === null
          ? <span className="rounded-lg border border-dashed border-slate-400 px-2 py-1 text-xs font-bold text-slate-600 dark:border-slate-500 dark:text-slate-300">{t('لسه ما اتحمّلش', 'Not loaded yet')}</span>
          : <span className="rf-num text-lg font-bold text-nile dark:text-white" dir="ltr">{fmtNum(rafeeqUsers, lang)}</span>}
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <Card
          title={t('الجمهور المثبت يوم بيوم', 'Installed audience by day')}
          subtitle={audience ? model.audienceRange : t('مش متاح', 'Not available')}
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
          <ReleaseState lang={lang} t={t} releases={model.releases} snapshot={model.snapshot} />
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
            : model.rating.state === 'none'
              ? <Empty title={t('مفيش تقييم', 'No rating yet')} body={t('جوجل مايعرضش الإجمالي غير لما التطبيق ياخد 5 تقييمات على الأقل.', 'Play hides the total until the app has five ratings.')} />
              : <Empty title={t('مش متاح', 'Not available')} body={t('تقرير التقييمات مش محمّل، فمفيش متوسط يتقرا.', 'The ratings report is not loaded, so there is no average to read.')} />}
        </Card>
      </div>

      <Card
        title={t('المراجعات المكتوبة', 'Written reviews')}
        subtitle={reviews.readAt ? <>{t('من Google Play · آخر سحب', 'From Google Play · read')} <span className="rf-num">{reviews.readAt}</span></> : t('من Google Play', 'From Google Play')}
      >
        {reviews.state === 'ready'
          ? <ul className="divide-y divide-line dark:divide-night-line">
              {reviews.rows.map(row => (
                <li key={row.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-[13px] font-semibold text-nile dark:text-white">
                      <Stars value={row.stars} />
                      {row.author || t('صاحب مراجعة', 'A reviewer')}
                    </span>
                    {row.at && <span className="rf-num text-xs text-slate-500 dark:text-slate-400">{playStamp(row.at, lang)}</span>}
                  </div>
                  {row.text
                    ? <p className="mt-1.5 text-[13px] leading-6 text-slate-700 dark:text-slate-200">{row.text}</p>
                    : <p className="mt-1.5 text-[13px] text-slate-500 dark:text-slate-400">{t('تقييم من غير كلام.', 'A rating with no words.')}</p>}
                  {row.reply && <p className="mt-2 rounded-lg border border-line/70 bg-mint-wash/40 p-2.5 text-xs leading-6 text-slate-700 dark:border-night-line dark:bg-brand/10 dark:text-slate-200"><b className="font-semibold text-nile dark:text-white">{t('ردّنا', 'Our reply')}:</b> {row.reply}</p>}
                </li>
              ))}
            </ul>
          : reviews.state === 'empty'
            ? <p className="py-2 text-[13px] leading-6 text-slate-600 dark:text-slate-300">{t('جوجل رجّعت صفر مراجعات مكتوبة وقت السحب.', 'Google returned no written reviews at read time.')}</p>
            : reviews.state === 'unavailable'
              ? <p className="py-2 text-[13px] leading-6 text-slate-600 dark:text-slate-300">{t('مش متاح', 'Not available')}{reviews.why ? ' — ' + reviews.why : ''}</p>
              : <p className="py-2 text-[13px] text-slate-500 dark:text-slate-400">{t('لسه ما اتحمّلش', 'Not loaded yet')}</p>}
      </Card>

      <Card title={t('اللي مش متاح من بلاي', 'What Play does not give us')} subtitle={t('بنكتبه صريح بدل ما نختفي', 'Stated plainly instead of hidden')}>
        <ul className="space-y-2 text-[13px] leading-6 text-slate-600 dark:text-slate-300">
          {(unavailable.length ? unavailable : [{ title: t('كل المصادر محمّلة', 'All sources loaded'), why: '' }]).map(item => (
            <li key={item.title} className="flex gap-2">
              <Info size={14} className="mt-1.5 shrink-0 text-slate-500 dark:text-slate-400" />
              <span><b className="font-semibold text-nile dark:text-white">{item.title}</b>{item.why ? ' — ' + item.why : ''}</span>
            </li>
          ))}
        </ul>
      </Card>
    </section>
  )
}

function Stars({ value }) {
  if (!Number.isFinite(value)) return null
  return (
    <span className="rf-num inline-flex items-center gap-0.5 text-brand dark:text-brand-light" dir="ltr" aria-label={`${value} / 5`}>
      {[1, 2, 3, 4, 5].map(n => (
        <Star key={n} size={13} className={n <= value ? 'fill-current' : 'opacity-25'} />
      ))}
    </span>
  )
}

// Four states, drawn differently on purpose: a number, a real «none», not fetched yet, and not
// obtainable. Each one carries its own reason so a missing figure can never read as a zero.
function PlayTile({ lang = 'ar', kpi, icon: Icon }) {
  const t = (ar, en) => (lang === 'en' ? en : ar)
  const dashed = kpi.state === 'unloaded'
  return (
    <div className={'flex h-full min-h-[108px] flex-col justify-start gap-2 rounded-xl border border-line bg-white p-4 text-start dark:border-night-line dark:bg-night-2' + (dashed ? ' border-dashed' : '')}>
      <div className="flex min-h-10 items-start gap-1.5">
        {Icon && <Icon size={22} aria-hidden="true" className="shrink-0 rounded-lg bg-mint-wash p-1 text-brand dark:bg-brand/20 dark:text-brand-light" />}
        <p className="text-[13px] font-medium text-slate-600 dark:text-slate-300">{kpi.label}</p>
      </div>
      <div className="mt-1 min-w-0">
        {kpi.state === 'value' && (
          <>
            <p className="rf-num text-[30px] font-bold leading-none text-nile dark:text-white" dir="ltr" style={{ textAlign: 'end' }}>{kpi.value}</p>
            <p className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              {kpi.foot && <span className="rf-num">{kpi.foot}</span>}
              {kpi.computed && <span className="rounded border border-line px-1 py-0.5 text-xs font-semibold text-slate-500 dark:border-night-line dark:text-slate-400">{t('محسوب عندنا', 'computed by us')}</span>}
            </p>
          </>
        )}
        {kpi.state === 'none' && (
          <>
            <p className="text-[19px] font-bold leading-tight text-nile dark:text-white">{t('مفيش', 'None')}</p>
            {kpi.why && <p className="mt-1 text-xs leading-tight text-slate-500 dark:text-slate-400">{kpi.why}</p>}
          </>
        )}
        {kpi.state === 'unloaded' && (
          <p className="inline-flex items-center whitespace-nowrap rounded-lg border border-dashed border-slate-400 px-2.5 py-1.5 text-xs font-bold text-slate-600 dark:border-slate-500 dark:text-slate-300">{t('لسه ما اتحمّلش', 'Not loaded yet')}</p>
        )}
        {kpi.state === 'unavailable' && (
          <>
            <p className="text-[19px] font-bold leading-tight text-nile dark:text-white">{t('مش متاح', 'Not available')}</p>
            {kpi.why && <p className="mt-1 text-xs leading-tight text-slate-500 dark:text-slate-400">{kpi.why}</p>}
          </>
        )}
      </div>
    </div>
  )
}

// Live when the API can read the tracks; otherwise the last console read, with its age on the card and
// greyed once it is more than a day old. An old figure that says how old it is beats «مش متاح» on the
// question the user actually asks.
function ReleaseState({ lang = 'ar', t, releases, snapshot }) {
  const live = Array.isArray(releases) && releases.length ? releases : null
  const age = snapshot ? snapshotAge(snapshot) : null
  const rows = live || (snapshot ? snapshot.releases : [])
  if (!rows.length) {
    return <Empty title={t('مش متاح', 'Not available')} body={t('حالة المراجعة مش متاحة من أي API، ومفيش لقطة محفوظة من الكونسول لسه.', 'Review state is not exposed by any API, and no console snapshot has been saved yet.')} />
  }
  return (
    <div className="space-y-2">
      <ul className={age && age.stale ? 'space-y-2 text-[13px] opacity-60' : 'space-y-2 text-[13px]'}>
        {rows.map(r => (
          <li key={r.version + r.status} className="flex items-center justify-between gap-2 border-b border-line pb-2 last:border-0 dark:border-night-line">
            <span className="rf-num font-bold text-nile dark:text-white" dir="ltr">{r.version}</span>
            <span className="text-slate-600 dark:text-slate-300">{r.status}{r.track ? <span className="ms-1.5 text-xs text-slate-500 dark:text-slate-400">· {r.track}</span> : null}</span>
          </li>
        ))}
      </ul>
      <p className="text-xs text-slate-500 dark:text-slate-400">
        {live
          ? t('مقروءة من Play Console الآن', 'Read from Play Console now')
          : <>{t('آخر قراءة من الكونسول', 'Last console read')} <span className="rf-num">{playStamp(snapshot.readAt, lang)}</span> · <span className={age && age.stale ? 'font-bold text-amber-700 dark:text-amber-300' : 'font-semibold'}>{ageLabel(age, lang)}</span>{age && age.stale ? t(' · الرقم قديم، راجع الكونسول', ' · stale, check the console') : ''}</>}
      </p>
    </div>
  )
}
