// Prototype: animated avatar characters. Motion is CSS inside the SVG (scoped classes),
// frozen via `still` (long lists) and via prefers-reduced-motion.
const CSS = `
.rfa-still *{animation:none!important}
@media (prefers-reduced-motion:reduce){.rfa *{animation:none!important}}
.rfa .cat-body{transform-box:fill-box;transform-origin:50% 100%;animation:rfa-pop 3.6s ease-in-out infinite}
.rfa .cat-ear-l{transform-box:fill-box;transform-origin:50% 100%;animation:rfa-ear 3.6s ease-in-out infinite}
.rfa .cat-ear-r{transform-box:fill-box;transform-origin:50% 100%;animation:rfa-ear 3.6s ease-in-out .15s infinite}
.rfa .blink{transform-box:fill-box;transform-origin:50% 50%;animation:rfa-blink 4s infinite}
.rfa .cat-tail{transform-box:fill-box;transform-origin:0% 100%;animation:rfa-tail 1.6s ease-in-out infinite}
.rfa .look{animation:rfa-look 4.4s ease-in-out infinite}
.rfa .brow{transform-box:fill-box;transform-origin:50% 50%;animation:rfa-brow 4.4s ease-in-out infinite}
.rfa .owl-head{transform-box:fill-box;transform-origin:50% 100%;animation:rfa-tilt 4.8s ease-in-out infinite}
.rfa .owl-wing-l{transform-box:fill-box;transform-origin:100% 0%;animation:rfa-flap 4.8s ease-in-out infinite}
.rfa .owl-wing-r{transform-box:fill-box;transform-origin:0% 0%;animation:rfa-flap 4.8s ease-in-out infinite reverse}
@keyframes rfa-pop{0%,12%{transform:translateY(7px)}22%,70%{transform:translateY(0)}82%,100%{transform:translateY(7px)}}
@keyframes rfa-ear{0%,30%{transform:rotate(0)}38%{transform:rotate(-12deg)}46%{transform:rotate(6deg)}54%,100%{transform:rotate(0)}}
@keyframes rfa-blink{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}
@keyframes rfa-tail{0%,100%{transform:rotate(-8deg)}50%{transform:rotate(14deg)}}
@keyframes rfa-look{0%,15%{transform:translateX(0)}28%,45%{transform:translateX(-2.8px)}60%,78%{transform:translateX(2.8px)}90%,100%{transform:translateX(0)}}
@keyframes rfa-brow{0%,55%,100%{transform:translateY(0)}65%,75%{transform:translateY(-1.2px)}}
@keyframes rfa-tilt{0%,20%,100%{transform:rotate(0)}30%,50%{transform:rotate(-13deg)}65%,85%{transform:rotate(13deg)}}
@keyframes rfa-flap{0%,60%,100%{transform:rotate(0)}70%{transform:rotate(-14deg)}80%{transform:rotate(0)}}
`
export function AnimatedGlyph({ shape, fg, accent, still = false }) {
  const cls = still ? 'rfa rfa-still' : 'rfa'
  if (shape === 'cat') return (
    <g className={cls}><style>{CSS}</style>
      <path className="cat-tail" d="M29 34c5 0 7-4 5-8" stroke={fg} strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <g className="cat-body">
        <polygon className="cat-ear-l" points="10,18 12,9 18,14" fill={accent} />
        <polygon className="cat-ear-r" points="30,18 28,9 22,14" fill={accent} />
        <circle cx="20" cy="22" r="10" fill={fg} />
        <g className="blink"><circle cx="16.5" cy="21" r="1.5" fill="#fff" /><circle cx="23.5" cy="21" r="1.5" fill="#fff" /></g>
        <polygon points="19,24 21,24 20,25.5" fill="#F4B942" />
        <path d="M17.5 27c1.5 1.3 3.5 1.3 5 0" stroke="#fff" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      </g>
    </g>)
  if (shape === 'face') return (
    <g className={cls}><style>{CSS}</style>
      <circle cx="20" cy="21" r="11" fill="#F6C99B" />
      <path d="M9.5 18c1-7 20-7 21 0c-5-3-16-3-21 0z" fill={fg} />
      <g className="brow"><path d="M13.5 15.5h4M22.5 15.5h4" stroke={fg} strokeWidth="1.3" strokeLinecap="round" /></g>
      <circle cx="16" cy="20" r="3" fill="#fff" /><circle cx="24" cy="20" r="3" fill="#fff" />
      <g className="look"><g className="blink"><circle cx="16" cy="20.2" r="1.5" fill={fg} /><circle cx="24" cy="20.2" r="1.5" fill={fg} /></g></g>
      <path d="M17 26.5c1.8 1.6 4.2 1.6 6 0" stroke="#8a4b2a" strokeWidth="1.4" fill="none" strokeLinecap="round" />
    </g>)
  if (shape === 'owl') return (
    <g className={cls}><style>{CSS}</style>
      <ellipse className="owl-wing-l" cx="9" cy="28" rx="3" ry="6" fill={accent} />
      <ellipse className="owl-wing-r" cx="31" cy="28" rx="3" ry="6" fill={accent} />
      <ellipse cx="20" cy="30" rx="8" ry="7" fill={fg} />
      <g className="owl-head">
        <circle cx="20" cy="20" r="10.5" fill={fg} />
        <polygon points="11,12 15,9 16,14" fill={accent} /><polygon points="29,12 25,9 24,14" fill={accent} />
        <circle cx="15.8" cy="19" r="4" fill="#fff" /><circle cx="24.2" cy="19" r="4" fill="#fff" />
        <g className="blink"><circle cx="16" cy="19" r="1.6" fill={fg} /><circle cx="24" cy="19" r="1.6" fill={fg} /></g>
        <polygon points="18.5,22 21.5,22 20,25" fill="#F4B942" />
      </g>
    </g>)
  return null
}
export const ANIMATED_SHAPES = ['cat', 'face', 'owl']
