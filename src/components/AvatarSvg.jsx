import { getAvatarById } from '../utils/communityProfile'

function ShapeGlyph({ shape, fg, accent }) {
  switch (shape) {
    case 'glasses':
      return (
        <g stroke={fg} strokeWidth="2.2" fill="none" strokeLinecap="round">
          <circle cx="15" cy="18" r="4" fill={accent} fillOpacity="0.2" />
          <circle cx="25" cy="18" r="4" fill={accent} fillOpacity="0.2" />
          <path d="M19 18h2M11 26c2.5 3 15.5 3 18 0" />
        </g>
      )
    case 'hijab':
      return (
        <g fill="none" stroke={fg} strokeWidth="2.2" strokeLinecap="round">
          <path d="M11 29c0-9 3-17 9-17s9 8 9 17" fill={accent} fillOpacity="0.22" />
          <circle cx="20" cy="19" r="5" fill="#fff" fillOpacity="0.6" />
        </g>
      )
    case 'crown':
      return <path d="M10 26l2-10 5 5 3-7 3 7 5-5 2 10H10z" fill={fg} stroke={accent} strokeWidth="1.5" strokeLinejoin="round" />
    case 'shield':
      return <path d="M20 9l9 4v7c0 6-4 10-9 12-5-2-9-6-9-12v-7l9-4z" fill={accent} fillOpacity="0.3" stroke={fg} strokeWidth="2" />
    case 'gem':
      return <path d="M14 12h12l4 6-10 12L10 18l4-6z" fill={accent} fillOpacity="0.35" stroke={fg} strokeWidth="2" strokeLinejoin="round" />
    case 'flame':
      return <path d="M21 9c3 4 6 7 6 12a7 7 0 11-14 0c0-3 2-6 4-8 0 3 2 4 3 4 0-3 1-6 1-8z" fill={accent} stroke={fg} strokeWidth="1.5" />
    case 'star':
      return <path d="M20 10l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1 3-6z" fill={accent} fillOpacity="0.4" stroke={fg} strokeWidth="1.8" strokeLinejoin="round" />
    case 'heart':
      return <path d="M20 29s-8-5-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0128 18c0 6-8 11-8 11z" fill={accent} fillOpacity="0.45" stroke={fg} strokeWidth="1.8" />
    case 'compass':
      return (
        <g stroke={fg} strokeWidth="2" fill="none">
          <circle cx="20" cy="20" r="9" />
          <polygon points="20,13 23,20 20,27 17,20" fill={accent} />
        </g>
      )
    case 'code':
      return <path d="M16 15l-5 5 5 5M24 15l5 5-5 5M21 13l-2 14" stroke={fg} strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    default:
      return (
        <g fill="none" stroke={fg} strokeWidth="2.2" strokeLinecap="round">
          <circle cx="20" cy="16" r="5" fill={accent} fillOpacity="0.3" />
          <path d="M11 30c1.5-5 16.5-5 18 0" />
        </g>
      )
  }
}

export default function AvatarSvg({ avatarId, isOfficial = false, isPro = false, size = 'md' }) {
  const dim = size === 'sm' ? 'h-9 w-9' : size === 'lg' ? 'h-14 w-14' : 'h-11 w-11'
  if (isOfficial || avatarId === 'rafeeq_official') {
    return (
      <div className={`${dim} shrink-0 grid place-items-center rounded-2xl bg-[#123F46] text-white font-extrabold shadow-sm ring-2 ring-[#F4B942]`}>
        R
      </div>
    )
  }
  const av = getAvatarById(avatarId)
  return (
    <div
      className={`${dim} shrink-0 overflow-hidden rounded-2xl shadow-sm ` + (isPro ? 'ring-2 ring-[#F4B942]' : 'ring-1 ring-black/5 dark:ring-white/10')}
      style={{ backgroundColor: av.bg }}
      title={av.label}
    >
      <svg viewBox="0 0 40 40" className="h-full w-full" aria-hidden="true">
        <ShapeGlyph shape={av.shape} fg={av.fg} accent={av.accent} />
      </svg>
    </div>
  )
}
