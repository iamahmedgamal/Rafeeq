// Animated avatar characters. Pure CSS motion (src/index.css, ".rfa" scope), every character has its own
// motion recipe. Pupils live inside an eye-white and can only move within it (amplitude < white - pupil),
// so nothing leaves its shape. `still` freezes a frame; prefers-reduced-motion freezes everything.
const SK = { light: '#F8D7B5', tan: '#E7AE80', brown: '#B97A50', dark: '#8A5A3B' }
const INK = '#1f2937'

// Eye: white + pupil + sparkle. mode picks the pupil path, lid picks blink style.
function Eyes({ lx = 16, rx = 24, y = 19, s = 1, mode = 'stare', lid = 'blink', pupil = INK, white = '#fff', arcs = false }) {
  const eye = (x, side) => (
    <g key={side}>
      <g className={`rfa-eye rfa-lid-${side === 'r' && lid === 'wink' ? 'wink' : lid === 'wink' ? 'blink' : lid}`}>
        <ellipse cx={x} cy={y} rx={2.5 * s} ry={2.7 * s} fill={white} />
        <g className={`rfa-pu rfa-p-${mode}`}>
          <circle cx={x} cy={y} r={1.35 * s} fill={pupil} />
          <circle cx={x + 0.5 * s} cy={y - 0.6 * s} r={0.45 * s} fill="#fff" />
        </g>
      </g>
      {lid === 'squint' && <path className="rfa-arc" d={`M${x - 2.2 * s} ${y + 0.8 * s}q${2.2 * s} ${-3.4 * s} ${4.4 * s} 0`} stroke={pupil} strokeWidth={1.3} fill="none" strokeLinecap="round" />}
    </g>
  )
  return <g>{eye(lx, 'l')}{eye(rx, 'r')}</g>
}
const Cheeks = ({ y = 24, dx = 7, c = '#F472B6', o = 0.35 }) => (<g opacity={o} fill={c}><ellipse cx={20 - dx} cy={y} rx="2" ry="1.2" /><ellipse cx={20 + dx} cy={y} rx="2" ry="1.2" /></g>)
// Shaded blob: fill + soft lower shade + top-left highlight, clipped to the same shape (clip ids are geometry-only)
function Blob({ id, fill, d, el }) {
  const shape = (p) => el ? el(p) : <path d={d} {...p} />
  return (
    <g>
      <clipPath id={`rfc-${id}`}>{shape({})}</clipPath>
      {shape({ fill })}
      <g clipPath={`url(#rfc-${id})`}>
        <ellipse cx="20" cy="38" rx="17" ry="13" fill="#000" opacity=".11" />
        <ellipse cx="14" cy="11" rx="7" ry="4" fill="#fff" opacity=".2" transform="rotate(-25 14 11)" />
      </g>
      {shape({ fill: 'none', stroke: '#000', strokeOpacity: 0.12, strokeWidth: 0.6 })}
    </g>
  )
}
const Orb = ({ id, cx, cy, rx, ry = rx, fill }) => <Blob id={id} fill={fill} el={(p) => <ellipse cx={cx} cy={cy} rx={rx} ry={ry} {...p} />} />
const Back = () => <g><circle cx="13" cy="9" r="15" fill="#fff" opacity=".16" /><ellipse cx="20" cy="37.500" rx="11" ry="2" fill="#000" opacity=".08" /></g>

const ANIMALS = {
  // peeks up from below, ear twitch, tail swish, steady stare with slow blink
  cat: ({ fg, accent }) => (<g><path className="rfa-tail" d="M28 35c6 0 8-5 6-9" stroke={fg} strokeWidth="2.600" fill="none" strokeLinecap="round" />
    <g className="rfa-m-pop">
      <polygon className="rfa-ear-l" points="10,19 11.500,8 18.500,14" fill={fg} /><polygon className="rfa-ear-r" points="30,19 28.500,8 21.500,14" fill={fg} />
      <polygon points="12,16 12.500,11.500 16,14.500" fill={accent} /><polygon points="28,16 27.500,11.500 24,14.500" fill={accent} />
      <Orb id="cat" cx="20" cy="22.500" rx="11" ry="10" fill={fg} />
      <Eyes lx={15.500} rx={24.500} y={21.500} mode="stare" lid="slow" />
      <path d="M18.700 25.200h2.600l-1.300 1.500z" fill="#F4A6B8" /><path d="M16.500 28c1.800 1.500 5.200 1.500 7 0" stroke="#fff" strokeOpacity=".8" strokeWidth="1.100" fill="none" strokeLinecap="round" />
      <g stroke="#fff" strokeOpacity=".5" strokeWidth=".6"><path d="M9 25h4M9 27l4-.8M31 25h-4M31 27l-4-.8" /></g><Cheeks y={26.500} dx={8} /></g></g>),
  // curious head tilt, floppy ears, panting tongue, darting eyes
  dog: ({ fg, accent }) => (<g><g className="rfa-m-tilt">
    <ellipse className="rfa-flop-l" cx="9.500" cy="20" rx="4" ry="7.500" fill={fg} transform="rotate(12 9.500 20)" /><ellipse className="rfa-flop-r" cx="30.500" cy="20" rx="4" ry="7.500" fill={fg} transform="rotate(-12 30.500 20)" />
    <Orb id="dog" cx="20" cy="21.500" rx="10.500" ry="10" fill={accent} />
    <ellipse cx="20" cy="26" rx="5.500" ry="4" fill="#fff" opacity=".85" />
    <Eyes lx={15.500} rx={24.500} y={19.500} mode="dart" lid="blink" />
    <ellipse cx="20" cy="23.800" rx="2.600" ry="1.800" fill={fg} />
    <path className="rfa-tongue" d="M18.600 27.200c.2 3.600 2.800 3.600 2.800 0z" fill="#F43F5E" /><path d="M17 26.600c1.200 1.300 2.300 1.300 3 0 .7 1.300 1.800 1.300 3 0" stroke={fg} strokeWidth=".9" fill="none" strokeLinecap="round" /></g></g>),
  // slow lazy roll, eyes gaze up and down, patches
  panda: ({ fg }) => (<g><g className="rfa-m-roll">
    <circle cx="11" cy="11.500" r="4.500" fill={fg} /><circle cx="29" cy="11.500" r="4.500" fill={fg} />
    <Orb id="panda" cx="20" cy="21.500" rx="11" ry="10.500" fill="#fff" />
    <ellipse cx="15.300" cy="20" rx="3.600" ry="4.200" fill={fg} transform="rotate(20 15.300 20)" /><ellipse cx="24.700" cy="20" rx="3.600" ry="4.200" fill={fg} transform="rotate(-20 24.700 20)" />
    <Eyes lx={15.300} rx={24.700} y={19.800} s={0.8} mode="up" lid="blink" />
    <ellipse cx="20" cy="25" rx="2.200" ry="1.500" fill={fg} /><path d="M17.500 27c1.500 1.400 3.500 1.400 5 0" stroke={fg} strokeWidth="1" fill="none" strokeLinecap="round" /><Cheeks y={25.500} dx={8.500} /></g></g>),
  // head swivel with quick dart eyes, wing flaps
  owl: ({ fg, accent }) => (<g>
    <ellipse className="rfa-wing-l" cx="9" cy="28" rx="3.200" ry="6.500" fill={accent} /><ellipse className="rfa-wing-r" cx="31" cy="28" rx="3.200" ry="6.500" fill={accent} />
    <Orb id="owlb" cx="20" cy="30" rx="8.500" ry="7.500" fill={fg} /><ellipse cx="20" cy="31.500" rx="5" ry="5" fill="#fff" opacity=".22" />
    <g className="rfa-m-swivel"><polygon points="10.500,12 14.500,8 16.500,14" fill={fg} /><polygon points="29.500,12 25.500,8 23.500,14" fill={fg} />
      <Orb id="owl" cx="20" cy="19.500" rx="11" ry="10.500" fill={fg} />
      <circle cx="15.500" cy="19" r="4.600" fill={accent} opacity=".55" /><circle cx="24.500" cy="19" r="4.600" fill={accent} opacity=".55" />
      <Eyes lx={15.500} rx={24.500} y={19} s={1.350} mode="look" lid="blink" />
      <path d="M18.300 22.500h3.400L20 26z" fill="#F4B942" /></g></g>),
  // ear flick, tail swish, sly wink
  fox: ({ fg, accent }) => (<g>
    <path className="rfa-tail" d="M29 33c7 2 9-5 7-10-1 5-4 7-7 7z" fill={fg} /><path d="M33.500 24.500c1.500 2 .5 4-1 5 1.500-1 2-3 1-5z" fill="#fff" />
    <g className="rfa-m-nod"><polygon className="rfa-ear-flick" points="9,20 11.500,7.500 19,14" fill={fg} /><polygon points="31,20 28.500,7.500 21,14" fill={fg} />
      <polygon points="12,17 12.500,11.500 16.500,14.500" fill="#3b1f10" opacity=".7" /><polygon points="28,17 27.500,11.500 23.500,14.500" fill="#3b1f10" opacity=".7" />
      <Blob id="fox" fill={fg} d="M9.500 20.500c0-6 5-9.500 10.500-9.500s10.500 3.500 10.500 9.500c0 5.500-5 10.500-10.500 10.500S9.500 26 9.500 20.500z" />
      <path d="M11.500 23.500c2.500 1 5 4.500 8.500 6 3.500-1.500 6-5 8.500-6-3.500-.5-6-2-8.500-4-2.500 2-5 3.500-8.500 4z" fill="#fff" />
      <Eyes lx={15.200} rx={24.800} y={19.800} s={0.9} mode="stare" lid="wink" pupil="#3b1f10" /><circle cx="20" cy="26" r="1.500" fill="#1f2937" /></g></g>),
  // shaking mane roar-rumble, steady regal stare
  lion: ({ fg, accent }) => (<g><g className="rfa-m-shake">
    <g className="rfa-mane"><circle cx="20" cy="20.500" r="15" fill={accent} /><circle cx="20" cy="20.500" r="15" fill="none" stroke="#000" strokeOpacity=".12" strokeWidth=".6" /></g>
    <circle cx="11" cy="11.500" r="3.500" fill={fg} /><circle cx="29" cy="11.500" r="3.500" fill={fg} />
    <Orb id="lion" cx="20" cy="21.500" rx="9.500" ry="9.500" fill={fg} />
    <Eyes lx={16} rx={24} y={19.500} s={0.85} mode="stare" lid="blink" />
    <path d="M18.300 23.500h3.400l-1.700 2z" fill="#7a3b1e" /><path className="rfa-mouth" d="M16.500 27.200c1.800 1.600 5.200 1.600 7 0" stroke="#7a3b1e" strokeWidth="1.100" fill="none" strokeLinecap="round" /></g></g>),
  // hops, ear wiggle, nose twitch
  rabbit: ({ fg, accent }) => (<g><g className="rfa-m-hop">
    <ellipse className="rfa-ear-l" cx="14.500" cy="9.500" rx="3.200" ry="8.500" fill={fg} /><ellipse className="rfa-ear-r" cx="25.500" cy="9.500" rx="3.200" ry="8.500" fill={fg} />
    <ellipse cx="14.500" cy="10" rx="1.500" ry="6" fill={accent} opacity=".55" /><ellipse cx="25.500" cy="10" rx="1.500" ry="6" fill={accent} opacity=".55" />
    <Orb id="rabbit" cx="20" cy="24" rx="10.500" ry="9.500" fill={fg} />
    <Eyes lx={15.500} rx={24.500} y={22.500} s={0.9} mode="dart" lid="blink" />
    <path className="rfa-nose" d="M18.600 25.800h2.800l-1.400 1.600z" fill={accent} /><rect x="18.800" y="28" width="2.400" height="2.600" rx=".7" fill="#fff" stroke="#000" strokeOpacity=".15" strokeWidth=".4" /><Cheeks y={26.500} dx={8} /></g></g>),
  // sleepy: nods off, heavy lids, ear wiggle
  koala: ({ fg, accent }) => (<g><g className="rfa-m-droop">
    <circle className="rfa-ear-l" cx="10" cy="14" r="5.500" fill={fg} /><circle className="rfa-ear-r" cx="30" cy="14" r="5.500" fill={fg} />
    <circle cx="10" cy="14" r="3" fill={accent} /><circle cx="30" cy="14" r="3" fill={accent} />
    <Orb id="koala" cx="20" cy="22" rx="10.500" ry="10" fill={fg} />
    <Eyes lx={15.500} rx={24.500} y={20.500} s={0.8} mode="down" lid="sleepy" />
    <ellipse cx="20" cy="25" rx="3" ry="3.600" fill="#1f2937" /><ellipse cx="19" cy="23.800" rx=".9" ry=".6" fill="#fff" opacity=".5" /></g></g>),
  // sharp head snaps, wing flap, intense unblinking stare
  falcon: ({ fg, accent }) => (<g>
    <path className="rfa-wing-l" d="M10 24c-6 0-7 9-5 12 4-1 7-5 8-8z" fill={accent} /><path className="rfa-wing-r" d="M30 24c6 0 7 9 5 12-4-1-7-5-8-8z" fill={accent} />
    <g className="rfa-m-snap"><Blob id="falcon" fill={fg} d="M9.500 22c0-7.500 4.500-11.500 10.500-11.500s10.500 4 10.500 11.500c0 5.500-4.500 9.500-10.500 9.500S9.500 27.500 9.500 22z" />
      <path d="M11 16.500c3-4 15-4 18 0-4-1.500-6-2-9-2s-5 .5-9 2z" fill={accent} />
      <Eyes lx={15.500} rx={24.500} y={20} s={0.9} mode="stare" lid="rare" white="#FEF3C7" pupil="#111827" />
      <path d="M17.500 22.500h5L20 28z" fill="#F4B942" stroke="#000" strokeOpacity=".15" strokeWidth=".4" /></g></g>),
  // waddles side to side, flippers flap
  penguin: ({ fg, accent }) => (<g><g className="rfa-m-waddle">
    <ellipse className="rfa-wing-l" cx="9.500" cy="27" rx="2.800" ry="6.500" fill={fg} /><ellipse className="rfa-wing-r" cx="30.500" cy="27" rx="2.800" ry="6.500" fill={fg} />
    <Orb id="pengb" cx="20" cy="26" rx="9.500" ry="11.500" fill={fg} /><ellipse cx="20" cy="28.500" rx="6" ry="8" fill="#fff" />
    <Orb id="peng" cx="20" cy="15" rx="8.500" ry="8" fill={fg} />
    <ellipse cx="16.500" cy="14.500" rx="3.200" ry="3.400" fill="#fff" /><ellipse cx="23.500" cy="14.500" rx="3.200" ry="3.400" fill="#fff" />
    <Eyes lx={16.500} rx={23.500} y={14.500} s={0.62} mode="look" lid="blink" />
    <path d="M17.500 17.500h5L20 21z" fill={accent} /><ellipse cx="16" cy="37.500" rx="3" ry="1.200" fill={accent} /><ellipse cx="24" cy="37.500" rx="3" ry="1.200" fill={accent} /></g></g>),
  // sniffing head lift, ear swivel
  deer: ({ fg, accent }) => (<g><g className="rfa-m-sniff">
    <g stroke="#92400E" strokeWidth="1.600" fill="none" strokeLinecap="round"><path d="M13.500 12.500l-3-7M13.500 12.500l-5 -.5M26.500 12.500l3-7M26.500 12.500l5-.5" /></g>
    <ellipse className="rfa-ear-swivel-l" cx="9.500" cy="16.500" rx="4" ry="2.200" fill={fg} transform="rotate(-20 9.500 16.500)" /><ellipse className="rfa-ear-swivel-r" cx="30.500" cy="16.500" rx="4" ry="2.200" fill={fg} transform="rotate(20 30.500 16.500)" />
    <Blob id="deer" fill={fg} d="M10.500 19c0-4.500 4-7 9.500-7s9.500 2.500 9.500 7c0 6.500-4 12-9.500 12s-9.500-5.500-9.500-12z" />
    <circle cx="14" cy="17" r=".6" fill="#fff" opacity=".7" /><circle cx="17" cy="15" r=".5" fill="#fff" opacity=".7" /><circle cx="26" cy="17" r=".6" fill="#fff" opacity=".7" />
    <Eyes lx={15.500} rx={24.500} y={20} s={0.88} mode="up" lid="blink" /><g className="rfa-nose"><ellipse cx="20" cy="27.500" rx="2.500" ry="1.800" fill="#1f2937" /></g></g></g>),
  // belly-breath, happy squint, ear wiggle
  bear: ({ fg, accent }) => (<g><g className="rfa-m-breathe">
    <circle className="rfa-ear-l" cx="10.500" cy="12" r="4.500" fill={fg} /><circle className="rfa-ear-r" cx="29.500" cy="12" r="4.500" fill={fg} />
    <circle cx="10.500" cy="12" r="2.200" fill={accent} opacity=".7" /><circle cx="29.500" cy="12" r="2.200" fill={accent} opacity=".7" />
    <Orb id="bear" cx="20" cy="21.500" rx="11" ry="10.500" fill={fg} /><ellipse cx="20" cy="25.500" rx="5.500" ry="4.200" fill={accent} />
    <Eyes lx={15} rx={25} y={19} s={0.82} mode="stare" lid="squint" /><ellipse cx="20" cy="23.500" rx="2" ry="1.400" fill="#1f2937" /><path d="M17.800 26.800c1.300 1.200 3.100 1.200 4.400 0" stroke="#1f2937" strokeWidth=".9" fill="none" strokeLinecap="round" /><Cheeks y={23} dx={9} /></g></g>),
  // chews slowly, proud sway, long lashes blink
  camel: ({ fg, accent }) => (<g><g className="rfa-m-sway">
    <ellipse className="rfa-ear-l" cx="12.500" cy="10.500" rx="2.200" ry="3.800" fill={fg} transform="rotate(-20 12.500 10.500)" /><ellipse className="rfa-ear-r" cx="27.500" cy="10.500" rx="2.200" ry="3.800" fill={fg} transform="rotate(20 27.500 10.500)" />
    <Blob id="camel" fill={fg} d="M11 17c0-4.500 4-7 9-7s9 2.500 9 7c0 3-1 5-1.500 8-.5 5-3 8-7.500 8s-7-3-7.500-8C12 22 11 20 11 17z" />
    <path d="M14 13c2-2 10-2 12 0-3-1-9-1-12 0z" fill={accent} opacity=".7" />
    <Eyes lx={15.500} rx={24.500} y={17.500} s={0.85} mode="look" lid="slow" />
    <g stroke={INK} strokeWidth=".7" strokeLinecap="round"><path d="M13 15.500l-1-1M15.500 14.800l-.3-1.200M24.500 14.800l.3-1.200M27 15.500l1-1" /></g>
    <g className="rfa-chew"><ellipse cx="20" cy="27.500" rx="5.500" ry="4.200" fill={accent} /><ellipse cx="18.200" cy="26.200" rx=".8" ry="1" fill={INK} /><ellipse cx="21.800" cy="26.200" rx=".8" ry="1" fill={INK} /><path d="M17.500 29.500c1.500 1 3.500 1 5 0" stroke={INK} strokeWidth=".9" fill="none" strokeLinecap="round" /></g></g></g>),
}

function Human({ skin = 'tan', body = '#168B78', hair = INK, style = 'short', glasses = false, beard = false, mustache = false, scarf, bow, m = 'nod', eyes = 'stare', lid = 'blink', extra, crown, tiara, halo, turban, headset, bowtie, flower, robe, brooch }) {
  const s = SK[skin] || skin
  const sc = scarf || '#7C3AED'
  const faceId = `h-${style}`
  // The head motion wraps the whole figure, the way the animals already do it (rfa-m-pop around the
  // face and the body together). It used to sit on the head group alone, so any motion with a
  // translate lifted the head off the shoulders, which is what the owner saw on his own avatar
  // (19:07). A head that nods or pops now takes the body with it, and nothing detaches.
  return (
    <g className={`rfa-m-${m}`}>
      <g className="rfa-breathe"><Blob id="hbody" fill={body} d="M6.500 40c0-8.500 6-11.500 13.500-11.500S33.500 31.500 33.500 40z" />
        <path d="M16.500 29c1 2.500 6 2.500 7 0z" fill={s} opacity=".9" />
        {style === 'hijab' && <Blob id="hscarf" fill={sc} d="M7.500 40c-1-9.500 3.500-14.500 12.500-14.500S33.500 30.500 32.500 40z" />}
        {robe && <g fill="none" stroke={robe} strokeWidth="1.3" strokeLinecap="round" strokeOpacity=".95"><path d="M15 30.4c2 2.2 8 2.2 10 0" /><path d="M20 31.6v8.4" /><path d="M14.2 33.6l2.6 2.2M25.8 33.6l-2.6 2.2" /></g>}
        {bowtie && <g><path d="M16.4 30.6l3 1.9-3 1.9zM23.6 30.6l-3 1.9 3 1.9z" fill={bowtie} stroke="#1f2937" strokeWidth=".4" /><circle cx="20" cy="32.5" r="1.1" fill={bowtie} stroke="#1f2937" strokeWidth=".4" /></g>}
        {brooch && <g><circle cx="20" cy="31.8" r="1.7" fill={brooch} stroke="#7C5A0F" strokeWidth=".45" /><circle cx="20" cy="31.8" r=".6" fill="#FFF7D6" /></g>}</g>
      <g>
        {halo && <ellipse className="rfa-halo" cx="20" cy="9.2" rx="9.6" ry="2.7" fill="none" stroke={halo} strokeWidth="1.7" strokeOpacity=".85" />}
        {style === 'long' && <g className="rfa-hair"><path d="M8.500 21c-1.500-10.500 5-15.500 11.500-15.500S33 10.500 31.500 21c0 6 .5 10 2 12.500-3.500 1-6.500-.500-7.500-4h-12c-1 3.500-4 5-7.500 4 1.500-2.500 2-6.500 2-12.500z" fill={hair} /></g>}
        {style === 'hijab' && <g className="rfa-hair"><Blob id="hijab" fill={sc} d="M8 22.500c-1-10.500 4-17 12-17s13 6.500 12 17c0 5.500-3.500 9.500-12 9.500S8 28 8 22.500z" /></g>}
        {style === 'curly' && <g className="rfa-curls" fill={hair}><circle cx="9.500" cy="14" r="5.200" /><circle cx="14.500" cy="8.500" r="5.200" /><circle cx="21.500" cy="7.500" r="5.200" /><circle cx="28.500" cy="11" r="5.200" /><circle cx="31" cy="18.500" r="4.200" /><circle cx="9" cy="20.500" r="4.200" /></g>}
        {style === 'pony' && <path className="rfa-pony" d="M29 11.500c6.500-.5 8 8 4.500 13-.5-4.500-2.500-7-5-7.500z" fill={hair} />}
        <Orb id={`hface`} cx="20" cy="19.500" rx="8.800" ry="9.400" fill={s} />
        {style === 'hijab' && <path d="M11 17.500c0-5 3-8.800 9-8.800s9 3.800 9 8.800c-3-2-5.500-3-9-3s-6 1-9 3z" fill={sc} />}
        {style === 'short' && <path className="rfa-hair" d="M10.500 18c-1.500-7.500 4-11 9.500-11s11 3.500 9.500 11c-2-3.500-5.500-5-9.500-5s-7.500 1.500-9.500 5z" fill={hair} />}
        {style === 'cap' && <g className="rfa-cap"><path d="M10 17c0-6.500 4.500-10 10-10s10 3.500 10 10z" fill={hair} /><path d="M18 16.500h14.500c0 2.500-3.500 3.500-7.500 3.500z" fill={hair} /><path d="M10 17h20" stroke="#000" strokeOpacity=".15" /></g>}
        {style === 'long' && <path d="M11 17.500c0-5.500 3.500-9 9-9s9 3.500 9 9c-3-2-5.500-3.500-9-3.500s-6 1.500-9 3.500z" fill={hair} />}
        {style === 'curly' && <path d="M11 16.500c1-4.500 4.500-6.500 9-6.500s8 2 9 6.500c-3-1.500-5.500-2.500-9-2.500s-6 1-9 2.500z" fill={hair} />}
        {style === 'pony' && <path className="rfa-hair" d="M10.500 18c-1.500-7.500 4-11 9.500-11s11 3.500 9.500 11c-2-3.500-5.500-5-9.500-5s-7.500 1.500-9.500 5z" fill={hair} />}
        {bow && <g className="rfa-bow"><path d="M27 10.500l5-3.200v6.400zM27 10.500l-4.500-3.200v6.400z" fill={bow} /><circle cx="27" cy="10.500" r="1.500" fill={bow} stroke="#000" strokeOpacity=".15" strokeWidth=".4" /></g>}
        <Eyes lx={15.800} rx={24.200} y={19.300} s={0.8} mode={eyes} lid={lid} />
        {glasses && <g fill="none" stroke="#111827" strokeWidth="1"><circle cx="15.800" cy="19.300" r="3.800" /><circle cx="24.200" cy="19.300" r="3.800" /><path d="M19.600 19.300h.8" /><path className="rfa-glint" d="M13.500 17.500l3 3" stroke="#fff" strokeWidth="1.100" strokeLinecap="round" /></g>}
        {mustache && <path className="rfa-stache" d="M15 23.500c2.500-1.800 7.500-1.800 10 0-2.500.8-7.500.8-10 0z" fill={hair} />}
        {beard && <path d="M11.500 22.500c1 7.500 5 10 8.500 10s7.500-2.500 8.500-10c-2 3.500-5 4.500-8.500 4.500s-6.500-1-8.500-4.500z" fill={hair} />}
        <path className={`rfa-smile ${extra === 'grin' ? 'rfa-grin' : ''}`} d={beard ? 'M17.500 26.200c1.500 1.200 3.500 1.200 5 0' : 'M17 24.800c1.700 1.700 4.300 1.700 6 0'} stroke={beard || mustache ? '#fff' : '#7a3b1e'} strokeWidth="1.200" fill="none" strokeLinecap="round" />
        {style !== 'hijab' || true ? <Cheeks y={23} dx={6.500} o={0.28} /> : null}
        {turban && <g><path d="M10.4 15.6c1.2-4.6 4.6-7.4 9.6-7.4s8.4 2.8 9.6 7.4c-3-1.6-6-2.4-9.6-2.4s-6.6.8-9.6 2.4z" fill={turban} stroke="#7C5A0F" strokeWidth=".5" /><path d="M28.6 14.6l2.6-2.2 1.2 3.6z" fill={turban} stroke="#7C5A0F" strokeWidth=".5" /></g>}
        {crown && <g className="rfa-crown"><path d="M12.6 12.4l1.4-5.6 3.4 2.8L20 5.4l2.6 4.2 3.4-2.8 1.4 5.6z" fill={crown} stroke="#7C5A0F" strokeWidth=".6" strokeLinejoin="round" /><rect x="12.6" y="12" width="14.8" height="1.7" rx=".8" fill={crown} stroke="#7C5A0F" strokeWidth=".5" /><circle cx="20" cy="8.6" r="1" fill="#FFF7D6" /></g>}
        {tiara && <g className="rfa-crown"><path d="M14.6 12.6l1-4 2.2 2.2L20 7.6l2.2 3.2 2.2-2.2 1 4z" fill={tiara} stroke="#7C5A0F" strokeWidth=".5" strokeLinejoin="round" /><circle cx="20" cy="10.6" r=".9" fill="#FFF7D6" /></g>}
        {headset && <g className="rfa-headset" fill="none" stroke={headset} strokeWidth="1.3" strokeLinecap="round"><path d="M11.2 18.6c0-5.2 3.9-9.2 8.8-9.2s8.8 4 8.8 9.2" /><rect x="9.6" y="17.4" width="2.6" height="4.6" rx="1.1" fill={headset} /><path d="M25.4 21.8c1.8.4 2.6 1.6 2.4 3.2" /></g>}
        {flower && <g className="rfa-flower"><circle cx="27.4" cy="12.2" r="1.5" fill={flower} /><circle cx="25.8" cy="11.2" r="1.3" fill={flower} /><circle cx="29" cy="11.2" r="1.3" fill={flower} /><circle cx="27.4" cy="12.2" r=".6" fill="#FFF7D6" /></g>}
      </g>
    </g>
  )
}

const HUMANS = {
  h_man: { skin: 'tan', hair: INK, style: 'short', body: '#168B78', m: 'nod', eyes: 'stare', lid: 'wink', extra: 'grin' },
  h_man_glasses: { skin: 'light', hair: '#4b2e1f', style: 'short', glasses: true, body: '#0284C7', m: 'tilt', eyes: 'up', lid: 'blink' },
  h_man_beard: { skin: 'brown', hair: INK, style: 'short', beard: true, body: '#9A3412', m: 'nod', eyes: 'think', lid: 'blink' },
  h_boy_cap: { skin: 'tan', hair: '#DC2626', style: 'cap', body: '#374151', m: 'hop', eyes: 'dart', lid: 'blink', extra: 'grin' },
  h_tech: { skin: 'light', hair: '#111827', style: 'short', glasses: true, body: '#0D9488', m: 'type', eyes: 'dart', lid: 'rare' },
  h_elder: { skin: 'tan', hair: '#E5E7EB', style: 'short', mustache: true, body: '#64748B', m: 'slownod', eyes: 'stare', lid: 'sleepy' },
  h_elder_f: { skin: 'tan', hair: '#E5E7EB', style: 'long', body: '#7C3AED', m: 'slownod', eyes: 'look', lid: 'squint' },
  h_girl_hair: { skin: 'light', hair: '#4b2e1f', style: 'long', body: '#E11D48', m: 'sway', eyes: 'stare', lid: 'blink' },
  h_girl_bow: { skin: 'tan', hair: INK, style: 'pony', bow: '#EC4899', body: '#F59E0B', m: 'tilt', eyes: 'stare', lid: 'wink', extra: 'grin' },
  h_girl_curly: { skin: 'brown', hair: INK, style: 'curly', body: '#0D9488', m: 'bounce', eyes: 'look', lid: 'blink' },
  h_girl_bob: { skin: 'light', hair: '#92400E', style: 'short', bow: '#38BDF8', body: '#6366F1', m: 'swing', eyes: 'up', lid: 'blink' },
  h_hijab: { skin: 'tan', style: 'hijab', scarf: '#7C3AED', body: '#312E81', m: 'sway', eyes: 'look', lid: 'squint' },
  h_hijab2: { skin: 'light', style: 'hijab', scarf: '#0D9488', body: '#115E59', m: 'sway', eyes: 'down', lid: 'blink' },
}
// Pro avatars (Dec 5 2026): their own art — royal/glow accessories and their own motion — instead of
// the flat Egyptian set with a container animation on top.
const PRO_HUMANS = {
  pro_1: { skin: 'tan', hair: '#1F2937', style: 'short', body: '#0F766E', robe: '#F4B942', crown: '#F4B942', m: 'aura', eyes: 'stare', lid: 'blink', extra: 'grin' },
  pro_2: { skin: 'light', style: 'hijab', scarf: '#1E3A8A', body: '#0B2529', halo: '#FDE68A', m: 'glow', eyes: 'up', lid: 'slow' },
  pro_3: { skin: 'brown', hair: '#0F172A', style: 'short', glasses: true, body: '#111827', headset: '#38BDF8', robe: '#38BDF8', m: 'snap', eyes: 'dart', lid: 'rare' },
  pro_4: { skin: 'tan', hair: '#3B1D14', style: 'long', body: '#7C2D12', tiara: '#F59E0B', flower: '#FB7185', m: 'pop', eyes: 'stare', lid: 'wink', extra: 'grin' },
  pro_5: { skin: 'tan', hair: '#E5E7EB', style: 'short', beard: true, body: '#14532D', turban: '#F4B942', robe: '#34D399', m: 'breathe', eyes: 'stare', lid: 'sleepy' },
  pro_6: { skin: 'tan', hair: '#E5E7EB', style: 'hijab', scarf: '#312E81', body: '#1E1B4B', brooch: '#F4B942', m: 'swivel', eyes: 'look', lid: 'squint' },
  pro_7: { skin: 'light', hair: '#111827', style: 'short', glasses: true, body: '#3B0764', bowtie: '#FDE047', robe: '#C084FC', m: 'tilt', eyes: 'up', lid: 'blink' },
  pro_8: { skin: 'brown', style: 'hijab', scarf: '#4C0519', body: '#831843', flower: '#FDE68A', halo: '#FB7185', m: 'think', eyes: 'down', lid: 'blink' }
}
Object.assign(HUMANS, PRO_HUMANS)

export const OBJECT_MOTION = {
  nile_felucca: 'rfa-bob', islamic_lantern: 'rfa-flicker', palm_oasis: 'rfa-sway', pharaoh_crown: 'rfa-shine',
  lotus: 'rfa-breathe-slow', astronaut: 'rfa-floaty', compass: 'rfa-spin', engineer_helmet: 'rfa-tilt', doctor_care: 'rfa-beat'
}
export const ANIMATED_SHAPES = [...Object.keys(ANIMALS), ...Object.keys(HUMANS)]
export function AnimatedGlyph({ shape, fg, accent, still = false }) {
  const cls = still ? 'rfa rfa-still' : 'rfa'
  if (ANIMALS[shape]) return <g className={cls}><Back />{ANIMALS[shape]({ fg, accent })}</g>
  if (HUMANS[shape]) return <g className={cls}><Back /><Human {...HUMANS[shape]} /></g>
  return null
}

