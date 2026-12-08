import React, { useEffect, useId, useRef, useState } from 'react'
import './rank-insignia.css'

// Keep these current rules untouched. Rendering fallback never awards a rank.
export const RANK_VISUALS = {
  new: { label: 'عضو جديد', min: 0 },
  active: { label: 'مشارك', min: 25 },
  guide: { label: 'مساهم', min: 75 },
  expert: { label: 'مرشد', min: 200 },
  ambassador: { label: 'قدوة', min: 500 }
}

// Illustrated rank medal. rankId must come from the app's existing getTierForPoints or a verified
// profile, never from Pro status or this renderer. Tapping the medal names the rank on screen
// (it also carries the name for screen readers), so the badge can stand alone anywhere.
export default function RankInsignia({ rankId = 'new', size = 24,
  assetBase = '/rank-insignia', playToken, className = '', still = false }) {
  const key = Object.hasOwn(RANK_VISUALS, rankId) ? rankId : 'new'
  const rank = RANK_VISUALS[key]
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const host = useRef(null)
  const [visible, setVisible] = useState(false)
  const [tip, setTip] = useState(null)
  useEffect(() => {
    const node = host.current
    if (!node) return
    if (!('IntersectionObserver' in window)) { setVisible(true); return }
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting),
      { threshold: 0.25 })
    io.observe(node)
    return () => io.disconnect()
  }, [])
  useEffect(() => {
    if (!tip) return
    const close = (event) => { if (!host.current?.contains(event.target)) setTip(null) }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', close)
    window.addEventListener('scroll', close, true)
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', close); window.removeEventListener('scroll', close, true) }
  }, [tip])
  return <span ref={host}
    className={`rf-rank-insignia ${visible ? 'is-visible' : ''} ${tip ? 'is-open' : ''} ${className}`}
    style={{ width: size, height: size }}>
    <button type="button" className="rf-rank-btn" title={`${rank.label} — من ${rank.min} نقطة`}
      aria-label={`${rank.label} — من ${rank.min} نقطة`} aria-expanded={!!tip}
      onClick={(event) => {
        event.stopPropagation(); event.preventDefault()
        if (tip) { setTip(null); return }
        const box = host.current?.getBoundingClientRect()
        if (!box) return
        const half = 78
        const left = Math.min(Math.max(box.left + box.width / 2, half + 8), (window.innerWidth || 360) - half - 8)
        // Above the badge unless the badge sits too near the top of the screen, where the tip would be
        // clipped; then it opens below instead.
        const below = box.top < 44
        setTip({ left, top: below ? box.bottom + 8 : box.top - 8, below })
      }}>
      <img src={`${assetBase}/rank-${key}.svg`} alt="" aria-hidden="true"
        className="rf-rank-art" width={size} height={size}/>
      <svg key={playToken ?? 'initial'} className="rf-rank-metal" viewBox="-8 -8 116 116"
        aria-hidden="true" focusable="false">
        <defs>
          <clipPath id={`shield-${uid}`}>
            <path d="M50 19L74 31v25c0 15-24 27-24 27S26 71 26 56V31z"/>
          </clipPath>
          <linearGradient id={`sheen-${uid}`}>
            <stop stopColor="#FFF9DE" stopOpacity="0"/>
            <stop offset=".5" stopColor="#FFF9DE" stopOpacity=".55"/>
            <stop offset="1" stopColor="#FFF9DE" stopOpacity="0"/>
          </linearGradient>
        </defs>
        {/* The shine fires the first time a post scrolls into view, which in a feed is movement nobody
            asked for (Ahmed, 9 Dec: a post that «بتتحرك كاني انزل البوست»). A feed asks for the medal
            without it; the profile sheet still gets the shine. */}
        <g clipPath={`url(#shield-${uid})`}>
          {!still && <path className="rf-rank-sheen" d="M-30 10h25l35 80H5z"
            fill={`url(#sheen-${uid})`}/>}
        </g>
      </svg>
    </button>
    {tip && <span className={'rf-rank-tip rf-rank-tip-fixed' + (tip.below ? ' is-below' : '')} role="status" aria-live="polite"
      style={{ position: 'fixed', left: tip.left, top: tip.top }}>{`${rank.label} · ${rank.min}+ نقطة`}</span>}
  </span>
}

