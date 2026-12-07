// One icon family for the home screen and the bottom bar.
// Every icon is a 24x24 inline SVG, never an image: one solid mass in the current
// text colour, one secondary mass at 45% of the same colour, and one small brass
// accent. Colour comes from the chip the icon sits in, so light and dark follow
// the theme, and there is nothing to load and nothing to cache.
const BRASS = '#F4B942'

const Svg = ({ size = 20, children, ...rest }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" {...rest}>{children}</svg>
)

export const IcWallet = props => (
  <Svg {...props}>
    <rect x="2.5" y="6" width="19" height="13.5" rx="3.5" fill="currentColor"/>
    <path d="M2.5 9.4h19v2.6h-19z" fill="currentColor" fillOpacity=".45"/>
    <circle cx="17.4" cy="15.4" r="2.1" fill={BRASS}/>
  </Svg>
)

export const IcBag = props => (
  <Svg {...props}>
    <path d="M5.1 8h13.8l.9 12.1a2 2 0 0 1-2 2.1H6.2a2 2 0 0 1-2-2.1L5.1 8Z" fill="currentColor"/>
    <path d="M9 8V6.4a3 3 0 0 1 6 0V8" stroke="currentColor" strokeOpacity=".45" strokeWidth="1.9" strokeLinecap="round"/>
    <circle cx="16.1" cy="14.4" r="1.9" fill={BRASS}/>
  </Svg>
)

export const IcCard = props => (
  <Svg {...props}>
    <rect x="2.6" y="6.6" width="16.6" height="12" rx="3.2" fill="currentColor" fillOpacity=".45"/>
    <path d="M15.4 2.6H22v6.6h-2.5V6.7l-5 5-1.8-1.8 5-5h-2.3V2.6Z" fill="currentColor"/>
    <circle cx="6.8" cy="16" r="1.7" fill={BRASS}/>
  </Svg>
)

export const IcAsk = props => (
  <Svg {...props}>
    <rect x="12" y="4" width="9.6" height="7.2" rx="2.6" fill="currentColor" fillOpacity=".45"/>
    <rect x="2.4" y="8" width="12.6" height="8.8" rx="2.8" fill="currentColor"/>
    <path d="M5.6 16.4 5 20.6l4.4-4.2Z" fill="currentColor"/>
    <circle cx="6.6" cy="12.4" r="1.4" fill={BRASS}/>
    <circle cx="11" cy="12.4" r="1.4" fill={BRASS}/>
  </Svg>
)

export const IcBolt = props => (
  <Svg {...props}>
    <path d="M13.6 2 5 13.8h5.3L9.7 22l8.7-12h-5.4L13.6 2Z" fill="currentColor"/>
    <circle cx="18.8" cy="4.6" r="1.6" fill={BRASS}/>
  </Svg>
)

export const IcPapers = props => (
  <Svg {...props}>
    <path d="M12 2.4 2.4 8.4h19.2L12 2.4Z" fill="currentColor"/>
    <path d="M4.8 9.8h2.6v8H4.8zM10.7 9.8h2.6v8h-2.6zM16.6 9.8h2.6v8h-2.6z" fill="currentColor" fillOpacity=".45"/>
    <path d="M2.4 19.4h19.2v2.4H2.4z" fill="currentColor"/>
    <circle cx="12" cy="5.4" r="1.3" fill={BRASS}/>
  </Svg>
)

export const IcTransit = props => (
  <Svg {...props}>
    <rect x="4.6" y="2.4" width="14.8" height="15.2" rx="4.2" fill="currentColor"/>
    <rect x="7.4" y="5" width="9.2" height="4.6" rx="1.4" fill={BRASS}/>
    <path d="M7 21.4 9.6 17.8M17 21.4 14.4 17.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
  </Svg>
)

export const IcWorship = props => (
  <Svg {...props}>
    <path d="M12 2.6c-3.7 2.5-5.9 5.4-5.9 8.4V19h11.8v-8c0-3-2.2-5.9-5.9-8.4Z" fill="currentColor"/>
    <path d="M2.8 19h18.4v2.6H2.8z" fill="currentColor" fillOpacity=".45"/>
    <circle cx="12" cy="10.8" r="2" fill={BRASS}/>
  </Svg>
)

export const IcFamily = props => (
  <Svg {...props}>
    <circle cx="8.4" cy="6.8" r="3.3" fill="currentColor"/>
    <path d="M2.2 20.6c0-3.7 2.8-6.1 6.2-6.1s6.2 2.4 6.2 6.1H2.2Z" fill="currentColor"/>
    <circle cx="17.6" cy="10.6" r="2.5" fill="currentColor" fillOpacity=".45"/>
    <path d="M12.6 20.6c0-2.7 2.2-4.6 5-4.6s5 1.9 5 4.6H12.6Z" fill="currentColor" fillOpacity=".45"/>
  </Svg>
)

export const IcVault = props => (
  <Svg {...props}>
    <rect x="4.2" y="9.8" width="15.6" height="11.4" rx="3.2" fill="currentColor"/>
    <path d="M8 9.8V7.2a4 4 0 0 1 8 0v2.6h-2.4V7.2a1.6 1.6 0 0 0-3.2 0v2.6H8Z" fill="currentColor" fillOpacity=".45"/>
    <circle cx="12" cy="15.4" r="2" fill={BRASS}/>
  </Svg>
)

export const IcSchool = props => (
  <Svg {...props}>
    <path d="M12 3 1.8 8 12 13l10.2-5L12 3Z" fill="currentColor"/>
    <path d="M5.4 10.8v5c0 1.9 3 3.5 6.6 3.5s6.6-1.6 6.6-3.5v-5L12 14.4l-6.6-3.6Z" fill="currentColor" fillOpacity=".45"/>
    <circle cx="12" cy="8" r="1.4" fill={BRASS}/>
  </Svg>
)

export const IcEmergency = props => (
  <Svg {...props}>
    <path d="M12 2.6 2 21h20L12 2.6Z" fill="currentColor"/>
    <path d="M11 8.6h2v6.4h-2zM11 16.4h2v2.2h-2z" fill={BRASS}/>
  </Svg>
)

export const IcGoals = props => (
  <Svg {...props}>
    <circle cx="12" cy="12" r="8.15" stroke="currentColor" strokeWidth="2.2"/>
    <circle cx="12" cy="12" r="4.4" stroke={BRASS} strokeWidth="1.5"/>
    <circle cx="12" cy="12" r="1.9" fill="currentColor"/>
  </Svg>
)

export const IcAbroad = props => (
  <Svg {...props}>
    <circle cx="12" cy="12" r="9.2" fill="currentColor"/>
    <path d="M12 2.8c3 3 3 15.4 0 18.4M12 2.8c-3 3-3 15.4 0 18.4M2.8 12h18.4" stroke={BRASS} strokeWidth="1.7" strokeLinecap="round"/>
  </Svg>
)

export const IcHome = props => (
  <Svg {...props}>
    <path d="M12 2.6 2.4 10.8h2.9V21h13.4V10.8h2.9L12 2.6Z" fill="currentColor"/>
    <rect x="10.3" y="15.4" width="3.4" height="5.6" rx="1" fill={BRASS}/>
  </Svg>
)

export const IcProfile = props => (
  <Svg {...props}>
    <circle cx="12" cy="12" r="9.4" fill="currentColor" fillOpacity=".4"/>
    <circle cx="12" cy="9.4" r="3.2" fill="currentColor"/>
    <path d="M5.6 19.6c0-3.3 2.9-5.4 6.4-5.4s6.4 2.1 6.4 5.4H5.6Z" fill="currentColor"/>
  </Svg>
)
