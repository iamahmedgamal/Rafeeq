import { getSavedLang } from '../utils/i18nData'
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
// profile, never from Pro status or this renderer.
// Ahmed, 9 Dec: a picture, not a control. Tapping the medal used to open a tooltip naming the rank -
// an 18px tap target, far under 44px, and the rank name belongs in the profile, not above the author's
// name in a feed card. The name stays on the element for screen readers, so nothing is lost by voice.
export default function RankInsignia({ rankId = 'new', size = 24,
  assetBase = '/rank-insignia', playToken, className = '', still = false }) {
  const key = Object.hasOwn(RANK_VISUALS, rankId) ? rankId : 'new'
  const rank = RANK_VISUALS[key]
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const host = useRef(null)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const node = host.current
    if (!node) return
    if (!('IntersectionObserver' in window)) { setVisible(true); return }
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting),
      { threshold: 0.25 })
    io.observe(node)
    return () => io.disconnect()
  }, [])
  return <span ref={host}
    className={`rf-rank-insignia ${visible ? 'is-visible' : ''} ${className}`}
    style={{ width: size, height: size }}
    role="img" aria-label={getSavedLang() === 'en' ? `${rank.label} — from ${rank.min} points` : `${rank.label} — من ${rank.min} نقطة`}>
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
  </span>
}
