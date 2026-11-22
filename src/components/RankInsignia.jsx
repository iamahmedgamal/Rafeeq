import React, { useEffect, useId, useRef, useState } from 'react'
import './rank-insignia.css'

// Keep these current rules untouched. Rendering fallback never awards a rank.
export const RANK_VISUALS = {
  new: { label: 'عضو جديد', min: 0 },
  active: { label: 'مشارك نشط', min: 25 },
  guide: { label: 'دليل مجتمعي', min: 75 },
  expert: { label: 'خبير رفيق', min: 200 },
  ambassador: { label: 'سفير رفيق', min: 500 }
}

// Proposal module only, not merged. rankId must come from the app's existing
// getTierForPoints or verified profile, never from Pro status or this renderer.
export default function RankInsignia({ rankId = 'new', size = 24,
  assetBase = '/rank-insignia', playToken, className = '' }) {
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
    style={{ width: size, height: size }} role="img" aria-label={rank.label}>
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
      <g clipPath={`url(#shield-${uid})`}>
        <path className="rf-rank-sheen" d="M-30 10h25l35 80H5z"
          fill={`url(#sheen-${uid})`}/>
      </g>
    </svg>
  </span>
}
