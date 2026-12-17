import { LOCATION_DENIED_HINT } from '../utils/location'
import { wt } from '../utils/worshipI18n.js'

// The prayer card's face: one definition, used by the home screen and by the dashboard's preview.
//
// It lives in its own file because a preview that draws its own copy of a card is a preview of nothing: the dashboard
// showed one shape while the app had another, and nobody could tell from the screen. Whatever this component draws is
// what the app draws, because the app draws this.
//
// The photograph is the card's own slot, as Muse defined it: `--rf-card-photo` carries the image and `rf-has-photo`
// turns the overlay on, both of them the stylesheet's (`src/index.css`). Nothing about the picture is baked into the
// file and no shading is drawn from here. With no photograph the class is absent, the variable is unset, and the card
// is the flat surface it has always been.
//
// Nothing here decides anything: every value arrives computed, so the home screen keeps its own logic and this file
// stays a surface.
export default function PrayerCardFace({ lang = 'ar', photo = '', np, npDay = '', prayerClock = '', prayerPeriod = '', clockText = '', remainingLabel = '', prayerProgress = null, liveLine = null, tap = '', align = '', emptyText = '', deniedHint = LOCATION_DENIED_HINT, locDenied = false, onOpen }) {
  // The card is Arabic on the home today, but it is a shared surface: the two labels it writes itself follow the
  // language it is given, so an English shell does not get an Arabic aria-label read out to it.
  const ar = lang !== 'en'
  return <section aria-label={ar ? wt("النهارده") : 'Today'} className="rf-prayer-card">
    <button onClick={onOpen} className={'rf-prayer-body rf-tap ' + tap + ' ' + align + (photo ? ' rf-has-photo' : '')} style={photo ? { '--rf-card-photo': `url("${photo}")` } : undefined}>
      {np
        ? <div className="flex min-h-[52px] items-center justify-between gap-2">
          {/* Reading order: prayer name, then its clock, then the time left. One row, as in Ahmed's frame. */}
          <div className="flex min-w-0 items-baseline gap-2">
            <span className="whitespace-nowrap text-[28px] font-bold">{np.label}{npDay ? <span className="ms-2 align-baseline text-[12px] font-normal" style={{ color: 'var(--rf-card-2nd-ink)' }}>{npDay}</span> : null}</span>
            {/* Muse, 13 Dec: a 32dp capsule with 15sp inside it. */}
            <span data-testid="home-prayer-clock-capsule" className="rf-prayer-clock-capsule rf-num inline-flex h-8 shrink-0 items-center justify-center whitespace-nowrap rounded-[16px] border-0 bg-[#F4B942] px-3 text-[15px] font-bold leading-none">{prayerClock}{prayerPeriod ? <span className="ms-[3px] text-[13px] font-semibold leading-none">{prayerPeriod}</span> : null}</span>
          </div>
          {/* role=timer, aria-live=off: a screen reader gets the words from remainingAr, never a second-by-second
              announcement. Each digit sits in a fixed cell so nothing on this line can shift. */}
          {clockText && <span role="timer" aria-live="off" aria-label={remainingLabel} data-testid="home-prayer-timer" className="rf-prayer-timer shrink-0">
            {clockText.split('').map((ch, i) => <span key={i} aria-hidden="true" className={ch === ':' ? 'rf-prayer-colon' : 'rf-prayer-digit'}>{ch}</span>)}
          </span>}
        </div>
        : <><p className="mt-2 text-[18px] font-bold leading-[22px]">{emptyText}</p>{locDenied && <p data-testid="home-location-denied" className="mt-1 text-[12px] font-normal leading-4" style={{ color: 'var(--rf-card-2nd-ink)' }}>{deniedHint}</p>}</>}
      {np && prayerProgress && <div role="progressbar" aria-label={ar ? wt("الوقت اللي عدى من الصلاة اللي فاتت لصلاة {label}", {label: (np.label)}) : `Time elapsed toward ${np.label}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={prayerProgress.pct} className="mt-[14px] h-[4px] w-full shrink-0 overflow-hidden rounded-full" style={{ background: 'var(--rf-card-amber-track)' }}>
        <div className="rf-prayer-fill h-full rounded-full" style={{ width: `${prayerProgress.pct}%`, background: 'var(--rf-card-amber)' }} />
      </div>}
      {liveLine && <p data-testid="home-live-line" className="rf-prayer-live mt-3"><span className="rf-prayer-live-occasion">{liveLine.occasion}</span>{liveLine.detail ? <><span className="rf-prayer-live-sep">·</span>{liveLine.detail}</> : null}</p>}
    </button>
  </section>
}
