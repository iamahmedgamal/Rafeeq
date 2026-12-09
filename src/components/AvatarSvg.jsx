import { useId } from 'react'
import { validAvatarImage } from '../utils/cosmetics'
import { AnimatedGlyph, ANIMATED_SHAPES, OBJECT_MOTION } from './AnimatedGlyphs'
import { getAvatarById, getFrameById } from '../utils/communityProfile'

function ShapeGlyph({ shape, fg, accent }) {
  switch (shape) {
    case 'cat':
      return (
        <g>
          <polygon points="10,18 12,9 18,14" fill={accent} />
          <polygon points="30,18 28,9 22,14" fill={accent} />
          <circle cx="20" cy="22" r="10" fill={fg} />
          <circle cx="16.5" cy="21" r="1.5" fill="#fff" />
          <circle cx="23.5" cy="21" r="1.5" fill="#fff" />
          <polygon points="19,24 21,24 20,25.5" fill="#F4B942" />
          <path d="M17.5 27c1.5 1.3 3.5 1.3 5 0" stroke="#fff" strokeWidth="1.4" fill="none" strokeLinecap="round" />
        </g>
      )
    case 'dog':
      return (
        <g>
          <ellipse cx="10.5" cy="21" rx="3.5" ry="7" fill={fg} />
          <ellipse cx="29.5" cy="21" rx="3.5" ry="7" fill={fg} />
          <circle cx="20" cy="21" r="9.5" fill={accent} />
          <circle cx="16.5" cy="19.5" r="1.5" fill={fg} />
          <circle cx="23.5" cy="19.5" r="1.5" fill={fg} />
          <ellipse cx="20" cy="23.5" rx="2.4" ry="1.6" fill={fg} />
          <path d="M18 26.5c1.3 1.2 2.7 1.2 4 0" stroke={fg} strokeWidth="1.5" fill="none" strokeLinecap="round" />
        </g>
      )
    case 'panda':
      return (
        <g>
          <circle cx="11.5" cy="12" r="4" fill={fg} />
          <circle cx="28.5" cy="12" r="4" fill={fg} />
          <circle cx="20" cy="21.5" r="10" fill="#fff" stroke={fg} strokeWidth="1.5" />
          <ellipse cx="15.8" cy="20" rx="3" ry="3.5" fill={fg} />
          <ellipse cx="24.2" cy="20" rx="3" ry="3.5" fill={fg} />
          <circle cx="16" cy="19.8" r="1.1" fill="#fff" />
          <circle cx="24" cy="19.8" r="1.1" fill="#fff" />
          <ellipse cx="20" cy="24.5" rx="2" ry="1.3" fill={fg} />
        </g>
      )
    case 'owl':
      return (
        <g>
          <circle cx="20" cy="21.5" r="10.5" fill={fg} />
          <polygon points="11,13 15,10 16,15" fill={accent} />
          <polygon points="29,13 25,10 24,15" fill={accent} />
          <circle cx="15.8" cy="20" r="4" fill="#fff" />
          <circle cx="24.2" cy="20" r="4" fill="#fff" />
          <circle cx="16" cy="20" r="1.6" fill={fg} />
          <circle cx="24" cy="20" r="1.6" fill={fg} />
          <polygon points="18.5,23 21.5,23 20,26" fill="#F4B942" />
        </g>
      )
    case 'fox':
      return (
        <g>
          <polygon points="9,19 12,8 18,14" fill={accent} />
          <polygon points="31,19 28,8 22,14" fill={accent} />
          <path d="M10 20c0-5.5 4.5-9 10-9s10 3.5 10 9l-10 11L10 20z" fill={accent} />
          <path d="M11.5 22l8.5 9 8.5-9c-2.5 1.5-5.5 2-8.5 2s-6-.5-8.5-2z" fill="#fff" />
          <circle cx="16.2" cy="19.5" r="1.4" fill={fg} />
          <circle cx="23.8" cy="19.5" r="1.4" fill={fg} />
          <circle cx="20" cy="29.5" r="1.6" fill={fg} />
        </g>
      )
    case 'lion':
      return (
        <g>
          <circle cx="20" cy="21" r="12.5" fill={accent} />
          <circle cx="20" cy="21.5" r="8.5" fill="#FEF3C7" />
          <circle cx="16.8" cy="20" r="1.4" fill={fg} />
          <circle cx="23.2" cy="20" r="1.4" fill={fg} />
          <polygon points="18.5,22.5 21.5,22.5 20,24.5" fill={fg} />
          <path d="M17.5 26c1.5 1.3 3.5 1.3 5 0" stroke={fg} strokeWidth="1.4" fill="none" strokeLinecap="round" />
        </g>
      )
    case 'rabbit':
      return (
        <g>
          <ellipse cx="15" cy="13" rx="2.8" ry="7.5" fill="#fff" stroke={accent} strokeWidth="1.5" />
          <ellipse cx="25" cy="13" rx="2.8" ry="7.5" fill="#fff" stroke={accent} strokeWidth="1.5" />
          <circle cx="20" cy="24" r="9" fill="#fff" stroke={accent} strokeWidth="1.5" />
          <circle cx="16.5" cy="22.5" r="1.4" fill={fg} />
          <circle cx="23.5" cy="22.5" r="1.4" fill={fg} />
          <ellipse cx="20" cy="25.5" rx="1.8" ry="1.2" fill={accent} />
        </g>
      )
    case 'koala':
      return (
        <g>
          <circle cx="10.5" cy="18" r="5" fill={accent} />
          <circle cx="29.5" cy="18" r="5" fill={accent} />
          <circle cx="20" cy="22" r="9.5" fill="#E2E8F0" stroke={fg} strokeWidth="1.3" />
          <circle cx="16" cy="20.5" r="1.4" fill={fg} />
          <circle cx="24" cy="20.5" r="1.4" fill={fg} />
          <ellipse cx="20" cy="24" rx="2.2" ry="3.2" fill={fg} />
        </g>
      )
    case 'falcon':
      return (
        <g>
          <circle cx="20" cy="21" r="10.5" fill={fg} />
          <path d="M11 20c3-4 15-4 18 0l-9 9-9-9z" fill="#fff" />
          <circle cx="16.2" cy="19" r="1.5" fill={fg} />
          <circle cx="23.8" cy="19" r="1.5" fill={fg} />
          <polygon points="18,22 22,22 20,27" fill="#F4B942" />
        </g>
      )
    case 'penguin':
      return (
        <g>
          <circle cx="20" cy="21.5" r="10.5" fill={fg} />
          <path d="M13 21.5c0-4 3-6 7-6s7 2 7 6c0 4.5-3 8-7 8s-7-3.5-7-8z" fill="#fff" />
          <circle cx="16.8" cy="19.5" r="1.4" fill={fg} />
          <circle cx="23.2" cy="19.5" r="1.4" fill={fg} />
          <polygon points="18,22.5 22,22.5 20,25.5" fill="#F59E0B" />
        </g>
      )
    case 'deer':
      return (
        <g>
          <path d="M13 13l-3-5M13 11l2-3M27 13l3-5M27 11l-2-3" stroke={fg} strokeWidth="2" strokeLinecap="round" />
          <circle cx="20" cy="22" r="9.5" fill={accent} />
          <ellipse cx="20" cy="25.5" rx="4.5" ry="3.2" fill="#FFF1F2" />
          <circle cx="16.5" cy="20" r="1.4" fill={fg} />
          <circle cx="23.5" cy="20" r="1.4" fill={fg} />
          <circle cx="20" cy="24.5" r="1.5" fill={fg} />
        </g>
      )
    case 'bear':
      return (
        <g>
          <circle cx="12" cy="13" r="4" fill={fg} />
          <circle cx="28" cy="13" r="4" fill={fg} />
          <circle cx="20" cy="22" r="10" fill={accent} />
          <ellipse cx="20" cy="25" rx="4.5" ry="3.5" fill="#F0FDF4" />
          <circle cx="16.5" cy="19.5" r="1.4" fill={fg} />
          <circle cx="23.5" cy="19.5" r="1.4" fill={fg} />
          <ellipse cx="20" cy="24" rx="2" ry="1.3" fill={fg} />
        </g>
      )
    case 'nile_felucca':
      return (
        <g>
          <path d="M21 8L12 24h9V8z" fill="#fff" stroke={fg} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M21 11l6 13h-6V11z" fill={accent} opacity="0.85" />
          <path d="M10 25.5h20l-3 4H13l-3-4z" fill={fg} />
          <path d="M9 32c3 1.2 6-1.2 9 0s6 1.2 9 0 4-1 4-1" stroke={accent} strokeWidth="1.6" fill="none" strokeLinecap="round" />
        </g>
      )
    case 'islamic_lantern':
      return (
        <g>
          <circle cx="20" cy="9" r="1.8" fill="none" stroke={fg} strokeWidth="1.4" />
          <polygon points="15,13 25,13 22,10.5 18,10.5" fill={fg} />
          <polygon points="13,13 27,13 25,26 15,26" fill={accent} stroke={fg} strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="20" cy="19.5" r="3" fill="#FFFBEB" />
          <polygon points="15,26 25,26 27,30 13,30" fill={fg} />
        </g>
      )
    case 'palm_oasis':
      return (
        <g>
          <circle cx="25" cy="14" r="4" fill="#F59E0B" opacity="0.85" />
          <path d="M18 29c.5-5 1-9 2-13" stroke={fg} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M20 16c-4-2-7-.5-8 2M20 16c4-2 7-.5 8 2M20 16c-3-4-6-4-8-2M20 16c3-4 6-4 8-2" stroke={accent} strokeWidth="2" fill="none" strokeLinecap="round" />
          <path d="M10 30c4-2 16-2 20 0" stroke={fg} strokeWidth="2" fill="none" strokeLinecap="round" />
        </g>
      )
    case 'pharaoh_crown':
      return (
        <g>
          <path d="M11 26L9 14l6 4 5-8 5 8 6-4-2 12H11z" fill={accent} stroke={fg} strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="11" y="26" width="18" height="3.5" rx="1" fill={fg} />
          <circle cx="20" cy="19" r="2" fill="#FFFBEB" />
        </g>
      )
    case 'doctor_care':
      return (
        <g>
          <rect x="11" y="13" width="18" height="16" rx="4" fill="#fff" stroke={fg} strokeWidth="1.6" />
          <path d="M16 13v-2a4 4 0 018 0v2" fill="none" stroke={fg} strokeWidth="1.6" />
          <path d="M20 17v8M16 21h8" stroke={accent} strokeWidth="2.6" strokeLinecap="round" />
        </g>
      )
    case 'engineer_helmet':
      return (
        <g>
          <path d="M11 23a9 9 0 0118 0H11z" fill={accent} stroke={fg} strokeWidth="1.5" />
          <rect x="18.5" y="12" width="3" height="9" rx="1" fill="#FEF3C7" />
          <rect x="9" y="23" width="22" height="3" rx="1.5" fill={fg} />
        </g>
      )
    case 'crescent':
      return <path d="M24 10a10 10 0 100 20 8 8 0 010-20z" fill={fg} stroke={accent} strokeWidth="1.5" />
    case 'bolt':
      return <path d="M22 8L12 22h7l-1 10 10-14h-7l1-10z" fill={fg} stroke={accent} strokeWidth="1.4" strokeLinejoin="round" />
    case 'star':
      return <path d="M20 9l3.2 6.5 7.2 1-5.2 5.1 1.2 7.2-6.4-3.4-6.4 3.4 1.2-7.2-5.2-5.1 7.2-1L20 9z" fill={fg} stroke={accent} strokeWidth="1.4" strokeLinejoin="round" />
    case 'crown':
      return <path d="M10 26l2-10 5 5 3-7 3 7 5-5 2 10H10z" fill={fg} stroke={accent} strokeWidth="1.5" strokeLinejoin="round" />
    case 'shield':
      return <path d="M20 9l9 4v7c0 6-4 10-9 12-5-2-9-6-9-12v-7l9-4z" fill={accent} fillOpacity="0.3" stroke={fg} strokeWidth="2" />
    case 'gem':
      return <path d="M14 12h12l4 6-10 12L10 18l4-6z" fill={accent} fillOpacity="0.35" stroke={fg} strokeWidth="2" strokeLinejoin="round" />
    case 'flame':
      return <path d="M21 9c3 4 6 7 6 12a7 7 0 11-14 0c0-3 2-6 4-8 0 3 2 4 3 4 0-3 1-6 1-8z" fill={accent} stroke={fg} strokeWidth="1.5" />
    case 'camel':
      return (
        <g>
          <path d="M12 29c0-6 2-11 4-11 1.5 0 2 2 3.5 2s2-4 4.5-4c2.5 0 4 4 4 13H12z" fill={accent} />
          <circle cx="14.5" cy="14" r="3.5" fill={fg} />
          <circle cx="13.5" cy="13.5" r="1" fill="#fff" />
        </g>
      )
    case 'lotus':
      return (
        <g>
          <path d="M20 9c3.5 4.5 3.5 11 0 16-3.5-5-3.5-11.5 0-16z" fill={accent} />
          <path d="M12 14c4.5 2.5 7 6.5 7 11-4.5-1.5-7.5-5.5-7-11z" fill={fg} opacity="0.85" />
          <path d="M28 14c-4.5 2.5-7 6.5-7 11 4.5-1.5 7.5-5.5 7-11z" fill={fg} opacity="0.85" />
          <ellipse cx="20" cy="27.5" rx="8" ry="2" fill={accent} />
        </g>
      )
    case 'astronaut':
      return (
        <g>
          <circle cx="20" cy="20" r="11" fill="#fff" stroke={fg} strokeWidth="1.6" />
          <rect x="13" y="14" width="14" height="9" rx="4.5" fill={fg} />
          <circle cx="17" cy="17.5" r="1.4" fill="#38BDF8" />
          <circle cx="23" cy="17.5" r="1.4" fill="#38BDF8" />
          <path d="M14 28h12" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )
    case 'compass':
      return (
        <g>
          <circle cx="20" cy="20" r="10.5" fill="#fff" stroke={fg} strokeWidth="1.8" />
          <polygon points="20,11 23,20 20,18.5 17,20" fill={accent} />
          <polygon points="20,29 23,20 20,21.5 17,20" fill={fg} />
          <circle cx="20" cy="20" r="1.8" fill="#F4B942" />
        </g>
      )
    case 'eg_man_1':
      return (
        <g>
          <path d="M9 38c1.5-7 20.5-7 22 0" fill={accent} />
          <circle cx="20" cy="19" r="7.5" fill="#F1C29B" />
          <path d="M12.5 17.5c0-5 3.5-8 7.5-8s7.5 3 7.5 8c-1.5-2.5-4-3.5-7.5-3.5s-6 1-7.5 3.5z" fill={fg} />
          <path d="M14 22.5c1.5 3.2 4 4.5 6 4.5s4.5-1.3 6-4.5c-1.5 1.4-3.8 2-6 2s-4.5-.6-6-2z" fill={fg} />
          <circle cx="17.3" cy="18.8" r="1.1" fill={fg} />
          <circle cx="22.7" cy="18.8" r="1.1" fill={fg} />
          <path d="M18 22.5c1.3.9 2.7.9 4 0" stroke="#fff" strokeWidth="1.1" fill="none" strokeLinecap="round" />
        </g>
      )
    case 'eg_man_glasses':
      return (
        <g>
          <path d="M9 38c1.5-7 20.5-7 22 0" fill={fg} />
          <circle cx="20" cy="19" r="7.5" fill="#EAC096" />
          <path d="M12.5 16.5c0-4.8 3.5-7.5 7.5-7.5s7.5 2.7 7.5 7.5c-2-2-4.5-2.8-7.5-2.8s-5.5.8-7.5 2.8z" fill="#1E293B" />
          <rect x="14.2" y="16.8" width="4.8" height="3.6" rx="1.2" fill="none" stroke={fg} strokeWidth="1.3" />
          <rect x="21" y="16.8" width="4.8" height="3.6" rx="1.2" fill="none" stroke={fg} strokeWidth="1.3" />
          <path d="M19 18.5h2" stroke={fg} strokeWidth="1.3" />
          <circle cx="16.6" cy="18.6" r="0.9" fill={fg} />
          <circle cx="23.4" cy="18.6" r="0.9" fill={fg} />
          <path d="M17.5 23c1.5 1 3.5 1 5 0" stroke={fg} strokeWidth="1.2" fill="none" strokeLinecap="round" />
        </g>
      )
    case 'eg_hijab_1':
      return (
        <g>
          <path d="M10 38c1-8 4-12 10-12s9 4 10 12" fill={accent} />
          <path d="M11 22c0-7 4-12 9-12s9 5 9 12c0 3.5-1.5 6.5-3.5 8.5h-11C12.5 28.5 11 25.5 11 22z" fill={accent} />
          <ellipse cx="20" cy="20" rx="6" ry="7" fill="#F5CBA7" />
          <circle cx="17.8" cy="19.5" r="1.1" fill={fg} />
          <circle cx="22.2" cy="19.5" r="1.1" fill={fg} />
          <path d="M18 23c1.3 1 2.7 1 4 0" stroke="#B45309" strokeWidth="1.2" fill="none" strokeLinecap="round" />
        </g>
      )
    case 'eg_hijab_2':
      return (
        <g>
          <path d="M9 38c1.5-8 5-11 11-11s9.5 3 11 11" fill={fg} />
          <path d="M11 21c0-6.5 4-11.5 9-11.5s9 5 9 11.5c0 4-2 7-4 9H15c-2-2-4-5-4-9z" fill={accent} />
          <ellipse cx="20" cy="20" rx="5.8" ry="6.6" fill="#EAC096" />
          <circle cx="17.8" cy="19.4" r="1" fill={fg} />
          <circle cx="22.2" cy="19.4" r="1" fill={fg} />
          <path d="M18 22.8c1.3 1 2.7 1 4 0" stroke="#9A3412" strokeWidth="1.2" fill="none" strokeLinecap="round" />
        </g>
      )
    case 'eg_woman_1':
      return (
        <g>
          <path d="M11 22c0-7 3.5-12 9-12s9 5 9 12v8H11v-8z" fill="#3B1D14" />
          <path d="M9 38c1.5-6.5 20.5-6.5 22 0" fill={accent} />
          <circle cx="20" cy="19.5" r="6.8" fill="#F5CBA7" />
          <path d="M13.5 17c2-2.5 5-3.5 6.5-3.5s4.5 1 6.5 3.5" stroke="#3B1D14" strokeWidth="2.4" fill="none" />
          <circle cx="17.6" cy="19.5" r="1.1" fill={fg} />
          <circle cx="22.4" cy="19.5" r="1.1" fill={fg} />
          <path d="M18 22.8c1.3 1 2.7 1 4 0" stroke="#BE123C" strokeWidth="1.2" fill="none" strokeLinecap="round" />
        </g>
      )
    case 'eg_elder_man':
      return (
        <g>
          <path d="M9 38c1.5-7 20.5-7 22 0" fill={fg} />
          <circle cx="20" cy="19.5" r="7.5" fill="#EAC096" />
          <path d="M12.5 17c0-4.5 3.5-7 7.5-7s7.5 2.5 7.5 7c-2-2-4.5-2.8-7.5-2.8s-5.5.8-7.5 2.8z" fill="#CBD5E1" />
          <path d="M14 22c1.5 3.5 4 5 6 5s4.5-1.5 6-5c-1.8 1.5-4 2-6 2s-4.2-.5-6-2z" fill="#E2E8F0" />
          <circle cx="17.5" cy="19.2" r="1.1" fill={fg} />
          <circle cx="22.5" cy="19.2" r="1.1" fill={fg} />
        </g>
      )
    case 'eg_elder_woman':
      return (
        <g>
          <path d="M10 38c1.5-7.5 5-11 10-11s8.5 3.5 10 11" fill={fg} />
          <path d="M11 21c0-6.5 4-11 9-11s9 4.5 9 11c0 4-2 7-4 9H15c-2-2-4-5-4-9z" fill="#E2E8F0" />
          <ellipse cx="20" cy="20" rx="5.8" ry="6.6" fill="#F1C29B" />
          <circle cx="17.8" cy="19.4" r="1" fill={fg} />
          <circle cx="22.2" cy="19.4" r="1" fill={fg} />
          <path d="M18 22.8c1.3 1 2.7 1 4 0" stroke={fg} strokeWidth="1.1" fill="none" strokeLinecap="round" />
        </g>
      )
    case 'eg_tech_man':
      return (
        <g>
          <path d="M9 38c1.5-7 20.5-7 22 0" fill={accent} />
          <circle cx="20" cy="19.5" r="7.5" fill="#EAC096" />
          <path d="M12.5 17c1-5 4-7.5 7.5-7.5s6.5 2.5 7.5 7.5c-2-2-4.5-2.5-7.5-2.5s-5.5.5-7.5 2.5z" fill={fg} />
          <path d="M11.5 19c0-5 3.8-9 8.5-9s8.5 4 8.5 9" fill="none" stroke={fg} strokeWidth="1.6" />
          <rect x="10.2" y="17.5" width="2.5" height="4.5" rx="1" fill={accent} />
          <rect x="27.3" y="17.5" width="2.5" height="4.5" rx="1" fill={accent} />
          <circle cx="17.4" cy="19.2" r="1.1" fill={fg} />
          <circle cx="22.6" cy="19.2" r="1.1" fill={fg} />
          <path d="M18 23c1.3.9 2.7.9 4 0" stroke={fg} strokeWidth="1.2" fill="none" strokeLinecap="round" />
        </g>
      )
    default:
      return (
        <g fill="none" stroke={fg} strokeWidth="2.2" strokeLinecap="round">
          <circle cx="20" cy="16" r="5" fill={accent} fillOpacity="0.3" />
          <path d="M11 30c1.5-5 16.5-5 18 0" />
        </g>
      )
  }
}

// ── Illustrated frames (Dec 5 2026) ───────────────────────────────────────────
// Real art instead of a bare Tailwind ring. Drawn in the avatar's own 40×40 space and allowed to
// overflow a few units outside it, so a crown or a laurel sits on the edge instead of on the face.
export const ART_FRAMES = new Set(['emerald', 'achievement', 'gold', 'flame', 'vip_royal'])

function FrameArt({ id, uid }) {
  if (id === 'emerald') {
    return (
      <svg className="rf-frame" viewBox="0 0 40 40" aria-hidden="true">
        <circle cx="20" cy="20" r="19.2" fill="none" stroke="#0F766E" strokeWidth="2.1" />
        <circle cx="20" cy="20" r="17.2" fill="none" stroke="#5EEAD4" strokeOpacity=".45" strokeWidth=".7" />
        <circle cx="20" cy="1.6" r="1.5" fill="#5EEAD4" />
      </svg>
    )
  }
  if (id === 'achievement') {
    // free frame: indigo ring + laurel wreath + a small star
    const leaf = (x, y, r, s) => <ellipse key={`${x}-${y}`} cx={x} cy={y} rx={1.5 * s} ry={2.6 * s} transform={`rotate(${r} ${x} ${y})`} />
    return (
      <svg className="rf-frame" viewBox="0 0 40 40" aria-hidden="true">
        <circle cx="20" cy="20" r="19.2" fill="none" stroke="#4F46E5" strokeWidth="2.4" />
        <circle cx="20" cy="20" r="17.1" fill="none" stroke="#A5B4FC" strokeOpacity=".5" strokeWidth=".7" />
        <g fill="#6366F1" stroke="#312E81" strokeWidth=".35">
          {[leaf(10.4, 30.2, 38, 1), leaf(13.4, 33.6, 18, 1), leaf(17.2, 35.6, 2, .9),
            leaf(29.6, 30.2, -38, 1), leaf(26.6, 33.6, -18, 1), leaf(22.8, 35.6, -2, .9)]}
        </g>
        <path d="M20 -0.6l1.5 3.3 3.6.4-2.7 2.5.8 3.5-3.2-1.8-3.2 1.8.8-3.5-2.7-2.5 3.6-.4z" fill="#6366F1" stroke="#312E81" strokeWidth=".4" />
      </svg>
    )
  }
  if (id === 'gold') {
    return (
      <svg className="rf-frame rf-frame-gold" viewBox="0 0 40 40" aria-hidden="true">
        <defs>
          <linearGradient id={`g-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#FFF3C4" />
            <stop offset=".28" stopColor="#E9B949" />
            <stop offset=".55" stopColor="#B45309" />
            <stop offset=".78" stopColor="#F7D774" />
            <stop offset="1" stopColor="#C98A12" />
          </linearGradient>
        </defs>
        <circle cx="20" cy="20" r="19.1" fill="none" stroke={`url(#g-${uid})`} strokeWidth="2.9" />
        <circle cx="20" cy="20" r="17.1" fill="none" stroke="#7C4A05" strokeOpacity=".55" strokeWidth=".8" />
        <g fill="#FFE9A8" stroke="#8A5A05" strokeWidth=".45">
          <path d="M12.6 5.6l1.5-4.4 3 2.2 2.9-3.1 2.9 3.1 3-2.2 1.5 4.4z" />
          <circle cx="20" cy="38.3" r="1.5" />
          <circle cx="3.1" cy="20" r="1.3" />
          <circle cx="36.9" cy="20" r="1.3" />
        </g>
      </svg>
    )
  }
  if (id === 'flame') {
    return (
      <svg className="rf-frame rf-frame-flame" viewBox="0 0 40 40" aria-hidden="true">
        <defs>
          <linearGradient id={`f-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FDE047" />
            <stop offset=".5" stopColor="#F97316" />
            <stop offset="1" stopColor="#B91C1C" />
          </linearGradient>
        </defs>
        <circle cx="20" cy="20" r="19.1" fill="none" stroke={`url(#f-${uid})`} strokeWidth="2.8" />
        <g className="rf-frame-ember" fill="#FDBA74">
          <circle cx="8.6" cy="6.2" r="1.1" /><circle cx="31.4" cy="6.2" r=".9" /><circle cx="20" cy="38.4" r="1" />
        </g>
      </svg>
    )
  }
  if (id === 'vip_royal') {
    return (
      <svg className="rf-frame rf-frame-vip" viewBox="0 0 40 40" aria-hidden="true">
        <circle cx="20" cy="20" r="19.1" fill="none" stroke="#8B5CF6" strokeWidth="2.8" />
        <circle cx="20" cy="20" r="17.1" fill="none" stroke="#DDD6FE" strokeOpacity=".55" strokeWidth=".8" />
        <g stroke="#4C1D95" strokeWidth=".5">
          <circle cx="20" cy="1.5" r="1.9" fill="#C4B5FD" />
          <circle cx="2.1" cy="28.4" r="1.5" fill="#A78BFA" />
          <circle cx="37.9" cy="28.4" r="1.5" fill="#A78BFA" />
        </g>
      </svg>
    )
  }
  return null
}

export default function AvatarSvg({ avatarId, frameId = 'default', isOfficial = false, isPro = false, size = 'md', still = false, entrance = false, bareFrame = false, studioAvatar, studioFrame }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  if (isOfficial || avatarId === 'official' || avatarId === 'rafeeq_logo') {
    return <img src="/icon-512.png" alt="رفيق الرسمي" className="h-10 w-10 rounded-full object-cover border-2 border-brand shadow-sm shrink-0" />
  }
  const dim = size === 'sm' ? 'h-9 w-9' : size === 'lg' ? 'h-14 w-14' : 'h-11 w-11'
  if (isOfficial || avatarId === 'rafeeq_official') {
    return (
      <div className={`${dim} shrink-0 grid place-items-center rounded-full bg-nile text-white font-extrabold shadow-sm ring-2 ring-brass`}>
        R
      </div>
    )
  }
  const av = getAvatarById(avatarId)
  const fr = getFrameById(frameId)
  // `still` is a picture, not a paused animation. It used to reach only the character inside, so the
  // wrapper's own ring motion, an illustrated frame's embers and the entrance kept running: a Pro
  // "flame" frame looped on a post in the feed (Ahmed, 9 Dec: «الصورة ... بتتحرك كاني انزل البوست»).
  const animCls = still || av.vipOnly ? '' : av.anim === 'flame' ? 'rf-av-flame' : av.anim === 'pulse' ? 'rf-av-pulse' : av.anim === 'float' ? 'rf-av-float' : ''
  // `entrance` is the picker asking for the arrival itself. `rf-av-still` freezes everything inside the
  // wrapper, the entrance included, so a card that is meant to land skips that one class and nothing else.
  const stillCls = still && !entrance ? ' rf-av-still' : ''
  const artFrame = av.vipOnly ? null : (ART_FRAMES.has(frameId) ? frameId : null)
  const frameCls = bareFrame ? '' : av.vipOnly
    ? 'ring-2 ring-fuchsia-400'
    : artFrame
      ? ''
      : frameId && frameId !== 'default'
        ? fr.ring
        : (isPro ? 'ring-2 ring-brass' : fr.ring)
  const source=studioAvatar?.image||(validAvatarImage(avatarId)?avatarId:null)
  if(source||studioFrame){
    return <span className={`${dim} relative inline-block shrink-0 rounded-full ${studioFrame?'':frameCls} ${still?'':(studioAvatar?.motion||studioFrame?.motion?'rf-pop':'')}${stillCls}`} style={{backgroundColor:av.bg}} data-av-chip="">
      {source?<img src={source} alt="" className="h-full w-full rounded-full object-cover"/>:
        <svg viewBox="0 0 40 40" className="h-full w-full" aria-hidden="true"><ShapeGlyph shape={av.shape} fg={av.fg} accent={av.accent}/></svg>}
      {studioFrame&&<img src={studioFrame.image} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-contain"/>}
      {!studioFrame&&artFrame&&<FrameArt id={artFrame} uid={uid}/>}
    </span>
  }

  // A free avatar is a still picture by design: the looping motion stays a Pro perk, and the picker's
  // twelve-card budget only ever counts pro cards. What it did not have was any sign of arriving, so a
  // grid of them read as a wall of stickers. One entrance, 260 ms, no loop, opacity and scale only, and
  // reduce-motion drops the scale and keeps the fade.
  // The picker asks for the arrival on every card it shows, the locked ones included: a grid where only the
  // free row lands reads as half loaded. The loop stays off there, because that gate is a separate one.
  const arrive = entrance || (!still && !av.proOnly) ? 'rf-av-in' : ''
  return (
    <div
      className={`${dim} relative shrink-0 rounded-full ${animCls} ${frameCls} ${arrive}${stillCls}`}
      style={{ backgroundColor: av.bg }} data-av-chip=""
      title={av.label}
    >
      <div className={'h-full w-full overflow-hidden rounded-full'+(still||av.proOnly?'':' rf-av-free-pulse')}>
        <svg viewBox="0 0 40 40" className="h-full w-full" aria-hidden="true">
          {ANIMATED_SHAPES.includes(av.shape)?<AnimatedGlyph shape={av.shape} fg={av.fg} accent={av.accent} still={still||!av.proOnly}/>:OBJECT_MOTION[av.shape]?<g className={`rfa ${OBJECT_MOTION[av.shape]}${still||!av.proOnly?' rfa-still':''}`}><ShapeGlyph shape={av.shape} fg={av.fg} accent={av.accent} /></g>:av.vipOnly?<g className={`rfa rfa-vip-${avatarId.replace('av_vip_','')}${still||!av.proOnly?' rfa-still':''}`}><ShapeGlyph shape={av.shape} fg={av.fg} accent={av.accent}/></g>:<g className={`rfa${still||!av.proOnly?' rfa-still':''}`}><ShapeGlyph shape={av.shape} fg={av.fg} accent={av.accent}/></g>}
        </svg>
      </div>
      {artFrame&&<FrameArt id={artFrame} uid={uid}/>}
    </div>
  )
}

