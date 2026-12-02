// Animated avatar characters. Motion is pure CSS (classes in src/index.css, ".rfa" scope).
// `still` freezes the frame (lists/feeds); prefers-reduced-motion freezes everything in CSS.
const SK = { light: '#F6D2AE', tan: '#E3A978', brown: '#B97A50', dark: '#8A5A3B' }
const Eyes = ({ y = 19, gap = 4, r = 1.5, color = '#1f2937', white = false }) => (
  <g className="rfa-look"><g className="rfa-blink">
    {white && <><circle cx={20 - gap} cy={y} r={r + 1.7} fill="#fff" /><circle cx={20 + gap} cy={y} r={r + 1.7} fill="#fff" /></>}
    <circle cx={20 - gap} cy={y} r={r} fill={color} /><circle cx={20 + gap} cy={y} r={r} fill={color} />
  </g></g>
)
const Smile = ({ y = 25, w = 2.6, color = '#7a3b1e' }) => <path d={`M${20 - w} ${y}c1 1.6 ${w * 1.4} 1.6 ${w * 2} 0`} stroke={color} strokeWidth="1.3" fill="none" strokeLinecap="round" />

function Human({ skin = 'tan', body = '#168B78', hair = '#1f2937', style = 'short', glasses = false, beard = false, mustache = false, scarf, bow }) {
  const s = SK[skin] || skin
  return (
    <g>
      <path className="rfa-breathe" d="M7 40c0-8 6-11 13-11s13 3 13 11z" fill={body} />
      {style === 'hijab' && <path className="rfa-breathe" d="M8 40c-1-9 3-14 12-14s13 5 12 14z" fill={scarf || '#7C3AED'} />}
      <g className="rfa-head">
        {style === 'long' && <path d="M9 20c-1-10 5-14 11-14s12 4 11 14c0 6 1 10 2 12-3 1-6 0-7-3H14c-1 3-4 4-7 3 1-2 2-6 2-12z" fill={hair} />}
        {style === 'hijab' && <path d="M8.5 22c-1-10 4-16 11.5-16S32.5 12 31.5 22c0 5-3 9-11.5 9S8.5 27 8.5 22z" fill={scarf || '#7C3AED'} />}
        {style === 'curly' && <g fill={hair}><circle cx="10" cy="14" r="5" /><circle cx="15" cy="9" r="5" /><circle cx="22" cy="8" r="5" /><circle cx="29" cy="12" r="5" /><circle cx="31" cy="19" r="4" /><circle cx="9" cy="20" r="4" /></g>}
        {style === 'pony' && <path className="rfa-pony" d="M29 12c6 0 7 8 4 12-1-4-3-6-5-6z" fill={hair} />}
        <ellipse cx="20" cy="19" rx="8.6" ry="9.2" fill={s} />
        {style === 'hijab' && <path d="M11.5 17c0-5 3-8.5 8.5-8.5s8.5 3.5 8.5 8.5c-3-2-5.5-3-8.5-3s-5.500 1-8.5 3z" fill={scarf || '#7C3AED'} />}
        {style === 'short' && <path d="M11 17c-1-7 4-10 9-10s10 3 9 10c-2-3-5-4.5-9-4.5S13 14 11 17z" fill={hair} />}
        {style === 'cap' && <g><path d="M10.5 16c0-6 4-9 9.500-9s9.500 3 9.500 9z" fill={hair} /><path d="M18 15.500h14c0 2-3 3-7 3z" fill={hair} /></g>}
        {style === 'bald' && null}
        {style === 'long' && <path d="M11.500 17c0-5.500 3.500-8.500 8.500-8.500s8.500 3 8.500 8.500c-3-2-5.500-3.500-8.500-3.500S14.500 15 11.500 17z" fill={hair} />}
        {style === 'curly' && <path d="M11.500 16c1-4 4-6 8.500-6s7.500 2 8.500 6c-3-1.500-5.500-2.500-8.500-2.500S14.500 14.500 11.500 16z" fill={hair} />}
        {style === 'pony' && <path d="M11 17c-1-7 4-10 9-10s10 3 9 10c-2-3-5-4.500-9-4.500S13 14 11 17z" fill={hair} />}
        {bow && <g className="rfa-bow"><path d="M27 10l5-3v6z M27 10l-4-3v6z" fill={bow} /><circle cx="27" cy="10" r="1.400" fill={bow} /></g>}
        {glasses && <g fill="none" stroke="#111827" strokeWidth="1"><circle cx="16" cy="19" r="3.200" /><circle cx="24" cy="19" r="3.200" /><path d="M19.200 19h1.600" /></g>}
        <Eyes y={19} gap={4} r={1.3} />
        {mustache && <path d="M15.500 23.500c2-1.500 7-1.500 9 0-2 .5-7 .5-9 0z" fill={hair} />}
        {beard && <path d="M12 22c1 7 5 9 8 9s7-2 8-9c-2 3-5 4-8 4s-6-1-8-4z" fill={hair} />}
        <Smile y={beard ? 25.500 : 24.500} color={beard || mustache ? '#fff' : '#7a3b1e'} />
      </g>
    </g>
  )
}

const Ear = ({ pts, fill, cls }) => <polygon className={cls} points={pts} fill={fill} />

const ANIMALS = {
  cat: ({ fg, accent }) => (<g>
    <path className="rfa-tail" d="M29 34c5 0 7-4 5-8" stroke={fg} strokeWidth="2.4" fill="none" strokeLinecap="round" />
    <g className="rfa-pop">
      <Ear cls="rfa-ear-l" pts="10,18 12,9 18,14" fill={accent} /><Ear cls="rfa-ear-r" pts="30,18 28,9 22,14" fill={accent} />
      <circle cx="20" cy="22" r="10" fill={fg} />
      <g className="rfa-blink"><circle cx="16.5" cy="21" r="1.500" fill="#fff" /><circle cx="23.500" cy="21" r="1.500" fill="#fff" /></g>
      <polygon points="19,24 21,24 20,25.500" fill="#F4B942" /><path d="M17.500 27c1.500 1.300 3.500 1.300 5 0" stroke="#fff" strokeWidth="1.400" fill="none" strokeLinecap="round" />
    </g></g>),
  dog: ({ fg, accent }) => (<g>
    <g className="rfa-head">
      <ellipse className="rfa-ear-l" cx="10.500" cy="21" rx="3.500" ry="7" fill={fg} /><ellipse className="rfa-ear-r" cx="29.500" cy="21" rx="3.500" ry="7" fill={fg} />
      <circle cx="20" cy="21" r="9.500" fill={accent} />
      <Eyes y={19.500} gap={3.500} r={1.500} color={fg} />
      <ellipse cx="20" cy="23.500" rx="2.400" ry="1.600" fill={fg} />
      <path className="rfa-tongue" d="M19 26.500c.5 3 2.500 3 3 0z" fill="#F43F5E" />
    </g></g>),
  panda: ({ fg }) => (<g><g className="rfa-head">
    <circle cx="11.500" cy="12" r="4" fill={fg} /><circle cx="28.500" cy="12" r="4" fill={fg} />
    <circle cx="20" cy="21.500" r="10" fill="#fff" stroke={fg} strokeWidth="1.500" />
    <ellipse cx="15.800" cy="20" rx="3" ry="3.500" fill={fg} /><ellipse cx="24.200" cy="20" rx="3" ry="3.500" fill={fg} />
    <g className="rfa-look"><g className="rfa-blink"><circle cx="16" cy="19.800" r="1.100" fill="#fff" /><circle cx="24" cy="19.800" r="1.100" fill="#fff" /></g></g>
    <ellipse cx="20" cy="24.500" rx="2" ry="1.300" fill={fg} /></g></g>),
  owl: ({ fg, accent }) => (<g>
    <ellipse className="rfa-wing-l" cx="9" cy="28" rx="3" ry="6" fill={accent} /><ellipse className="rfa-wing-r" cx="31" cy="28" rx="3" ry="6" fill={accent} />
    <ellipse cx="20" cy="30" rx="8" ry="7" fill={fg} />
    <g className="rfa-tilt"><circle cx="20" cy="20" r="10.500" fill={fg} />
      <polygon points="11,12 15,9 16,14" fill={accent} /><polygon points="29,12 25,9 24,14" fill={accent} />
      <circle cx="15.800" cy="19" r="4" fill="#fff" /><circle cx="24.200" cy="19" r="4" fill="#fff" />
      <g className="rfa-look"><g className="rfa-blink"><circle cx="16" cy="19" r="1.600" fill={fg} /><circle cx="24" cy="19" r="1.600" fill={fg} /></g></g>
      <polygon points="18.500,22 21.500,22 20,25" fill="#F4B942" /></g></g>),
  fox: ({ fg, accent }) => (<g>
    <path className="rfa-tail" d="M30 33c6 1 8-5 6-9-1 4-4 5-6 5z" fill={fg} />
    <g className="rfa-head"><Ear cls="rfa-ear-l" pts="9,19 12,8 18,14" fill={accent} /><Ear cls="rfa-ear-r" pts="31,19 28,8 22,14" fill={accent} />
      <path d="M10 20c0-6 5-9 10-9s10 3 10 9c0 6-5 11-10 11s-10-5-10-11z" fill={fg} />
      <path d="M13 24c2 3 4 5 7 5s5-2 7-5c-3 0-5-1-7-3-2 2-4 3-7 3z" fill="#fff" />
      <Eyes y={20} gap={4.500} r={1.300} color="#1f2937" /><circle cx="20" cy="26" r="1.200" fill="#1f2937" /></g></g>),
  lion: ({ fg, accent }) => (<g><g className="rfa-head">
    <g className="rfa-mane"><circle cx="20" cy="20" r="14" fill={accent} /></g>
    <circle cx="20" cy="21" r="9" fill={fg} /><circle cx="12.500" cy="12.500" r="3" fill={fg} /><circle cx="27.500" cy="12.500" r="3" fill={fg} />
    <Eyes y={19.500} gap={3.500} r={1.400} color="#1f2937" /><ellipse cx="20" cy="24" rx="2.200" ry="1.500" fill="#7a3b1e" /><path d="M17.500 26.500c1.500 1.200 3.500 1.200 5 0" stroke="#7a3b1e" strokeWidth="1.200" fill="none" strokeLinecap="round" /></g></g>),
  rabbit: ({ fg, accent }) => (<g><g className="rfa-head">
    <ellipse className="rfa-ear-l" cx="14.500" cy="9" rx="3" ry="8" fill={fg} /><ellipse className="rfa-ear-r" cx="25.500" cy="9" rx="3" ry="8" fill={fg} />
    <ellipse cx="14.500" cy="9.500" rx="1.400" ry="5.500" fill={accent} opacity=".6" /><ellipse cx="25.500" cy="9.500" rx="1.400" ry="5.500" fill={accent} opacity=".6" />
    <circle cx="20" cy="23" r="9.500" fill={fg} /><Eyes y={22} gap={3.500} r={1.400} color="#1f2937" />
    <ellipse cx="20" cy="25.500" rx="1.600" ry="1.200" fill={accent} /><rect x="19" y="27" width="2" height="2" rx=".5" fill="#fff" /></g></g>),
  koala: ({ fg, accent }) => (<g><g className="rfa-head">
    <circle className="rfa-ear-l" cx="10.500" cy="14" r="5" fill={fg} /><circle className="rfa-ear-r" cx="29.500" cy="14" r="5" fill={fg} />
    <circle cx="10.500" cy="14" r="2.500" fill={accent} /><circle cx="29.500" cy="14" r="2.500" fill={accent} />
    <circle cx="20" cy="22" r="10" fill={fg} /><Eyes y={20.500} gap={4} r={1.400} color="#111827" />
    <ellipse cx="20" cy="24.500" rx="2.800" ry="3.200" fill="#1f2937" /></g></g>),
  falcon: ({ fg, accent }) => (<g>
    <path className="rfa-wing-l" d="M10 24c-5 0-6 8-5 11 3-1 6-4 7-7z" fill={accent} /><path className="rfa-wing-r" d="M30 24c5 0 6 8 5 11-3-1-6-4-7-7z" fill={accent} />
    <g className="rfa-tilt"><path d="M10 22c0-7 4-11 10-11s10 4 10 11c0 5-4 9-10 9s-10-4-10-9z" fill={fg} />
      <path d="M12 17c3-3 13-3 16 0-3-1-5-1.500-8-1.500S15 16 12 17z" fill={accent} />
      <Eyes y={20} gap={4} r={1.300} color="#fff" /><polygon points="18,22.500 22,22.500 20,27" fill="#F4B942" /></g></g>),
  penguin: ({ fg, accent }) => (<g>
    <ellipse className="rfa-wing-l" cx="9.500" cy="27" rx="2.600" ry="6" fill={fg} /><ellipse className="rfa-wing-r" cx="30.500" cy="27" rx="2.600" ry="6" fill={fg} />
    <ellipse cx="20" cy="26" rx="9" ry="11" fill={fg} /><ellipse cx="20" cy="28" rx="5.800" ry="8" fill="#fff" />
    <g className="rfa-tilt"><circle cx="20" cy="15" r="8" fill={fg} /><circle cx="16.500" cy="14" r="2.600" fill="#fff" /><circle cx="23.500" cy="14" r="2.600" fill="#fff" />
      <g className="rfa-look"><g className="rfa-blink"><circle cx="16.500" cy="14" r="1.100" fill={fg} /><circle cx="23.500" cy="14" r="1.100" fill={fg} /></g></g>
      <polygon points="17.500,17 22.500,17 20,20.500" fill={accent} /></g></g>),
  deer: ({ fg, accent }) => (<g><g className="rfa-head">
    <g stroke="#92400E" strokeWidth="1.500" fill="none" strokeLinecap="round"><path d="M13 12l-3-6M13 12l-5-1M27 12l3-6M27 12l5-1" /></g>
    <ellipse className="rfa-ear-l" cx="10" cy="16" rx="3.500" ry="2" fill={fg} /><ellipse className="rfa-ear-r" cx="30" cy="16" rx="3.500" ry="2" fill={fg} />
    <path d="M11 19c0-4 4-6 9-6s9 2 9 6c0 6-4 11-9 11s-9-5-9-11z" fill={fg} /><Eyes y={20} gap={4} r={1.400} color="#1f2937" />
    <ellipse cx="20" cy="27" rx="2.200" ry="1.600" fill="#1f2937" /></g></g>),
  bear: ({ fg, accent }) => (<g><g className="rfa-head">
    <circle className="rfa-ear-l" cx="11" cy="12" r="4" fill={fg} /><circle className="rfa-ear-r" cx="29" cy="12" r="4" fill={fg} />
    <circle cx="20" cy="21.500" r="10.500" fill={fg} /><ellipse cx="20" cy="25" rx="5" ry="4" fill={accent} />
    <Eyes y={19} gap={4} r={1.400} color="#1f2937" /><ellipse cx="20" cy="23.500" rx="1.800" ry="1.200" fill="#1f2937" /></g></g>),
}

const HUMANS = {
  h_man: { skin: 'tan', hair: '#1f2937', style: 'short', body: '#168B78' },
  h_man_glasses: { skin: 'light', hair: '#4b2e1f', style: 'short', glasses: true, body: '#0284C7' },
  h_man_beard: { skin: 'brown', hair: '#1f2937', style: 'short', beard: true, body: '#9A3412' },
  h_boy_cap: { skin: 'tan', hair: '#DC2626', style: 'cap', body: '#374151' },
  h_tech: { skin: 'light', hair: '#111827', style: 'short', glasses: true, body: '#0D9488' },
  h_elder: { skin: 'tan', hair: '#E5E7EB', style: 'short', mustache: true, body: '#64748B' },
  h_elder_f: { skin: 'tan', hair: '#E5E7EB', style: 'long', body: '#7C3AED' },
  h_girl_hair: { skin: 'light', hair: '#4b2e1f', style: 'long', body: '#E11D48' },
  h_girl_bow: { skin: 'tan', hair: '#1f2937', style: 'pony', bow: '#EC4899', body: '#F59E0B' },
  h_girl_curly: { skin: 'brown', hair: '#1f2937', style: 'curly', body: '#0D9488' },
  h_girl_bob: { skin: 'light', hair: '#92400E', style: 'short', bow: '#38BDF8', body: '#6366F1' },
  h_hijab: { skin: 'tan', style: 'hijab', scarf: '#7C3AED', body: '#312E81' },
  h_hijab2: { skin: 'light', style: 'hijab', scarf: '#0D9488', body: '#115E59' },
}
// object-style characters reuse the static glyph and get a whole-group motion class
export const OBJECT_MOTION = {
  nile_felucca: 'rfa-bob', islamic_lantern: 'rfa-flicker', palm_oasis: 'rfa-sway', pharaoh_crown: 'rfa-shine',
  lotus: 'rfa-bob', astronaut: 'rfa-floaty', compass: 'rfa-spin', engineer_helmet: 'rfa-tilt', doctor_care: 'rfa-bob', camel: 'rfa-sway'
}
export const ANIMATED_SHAPES = [...Object.keys(ANIMALS), ...Object.keys(HUMANS)]
export function AnimatedGlyph({ shape, fg, accent, still = false }) {
  const cls = still ? 'rfa rfa-still' : 'rfa'
  if (ANIMALS[shape]) return <g className={cls}>{ANIMALS[shape]({ fg, accent })}</g>
  if (HUMANS[shape]) return <g className={cls}><Human {...HUMANS[shape]} /></g>
  return null
}
